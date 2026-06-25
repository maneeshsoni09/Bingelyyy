import { unstable_cache } from "next/cache";
import { Client } from "pg";

export interface OMDBMedia {
  imdb_id: string;
  title: string;
  type: "MOVIE" | "TV";
  poster: string | null;
  overview: string;
  genres: string;
  runtime: string;
  release_date: string;
  vote_average: number;
}

const API_KEY = process.env.OMDB_API_KEY || process.env.TMDB_API_KEY || "";
const BASE_URL = "https://www.omdbapi.com";

// Helper for database queries to prevent connection leaks
async function dbQuery(sql: string, params: any[] = []) {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });
  await client.connect();
  try {
    return await client.query(sql, params);
  } finally {
    await client.end();
  }
}

// Slugify helper to build clean synthetic imdb_ids
function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "");
}

// Robust Gemini query client with retry mechanism
async function queryGemini(prompt: string): Promise<any> {
  const apiKey = process.env.GEMINI_API_KEY || "";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;


  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: prompt }]
          }],
          generationConfig: {
            responseMimeType: "application/json"
          }
        }),
        signal: AbortSignal.timeout(12000),
      });

      if (response.status === 200) {
        const data = await response.json();
        const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (responseText) {
          return JSON.parse(responseText.trim());
        }
      }
      console.warn(`Gemini API attempt ${attempt} failed with status ${response.status}`);
    } catch (err: any) {
      console.warn(`Gemini API attempt ${attempt} encountered error:`, err.message);
    }

    if (attempt < 3) {
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
    }
  }

  throw new Error("Gemini API request failed after 3 retries");
}

/**
 * Searches for movies and TV shows from OMDB. Falls back to Gemini API & database cache if OMDB fails/returns nothing.
 */
export async function searchMedia(query: string): Promise<OMDBMedia[]> {
  if (!query) return [];

  // 1. Try OMDB search first
  if (API_KEY && API_KEY !== "MOCK_OMDB_KEY") {
    try {
      const url = `${BASE_URL}/?apikey=${API_KEY}&s=${encodeURIComponent(query)}`;
      const res = await fetch(url, { next: { revalidate: 3600 } });
      if (res.ok) {
        const data = await res.json();
        if (data.Response === "True" && data.Search && data.Search.length > 0) {
          const uniqueResults: OMDBMedia[] = [];
          const seen = new Set<string>();
          for (const item of data.Search) {
            if (!item.imdbID || seen.has(item.imdbID)) continue;
            seen.add(item.imdbID);
            const isMovie = item.Type === "movie";
            uniqueResults.push({
              imdb_id: item.imdbID,
              title: item.Title,
              type: isMovie ? ("MOVIE" as const) : ("TV" as const),
              poster: item.Poster !== "N/A" ? item.Poster : null,
              overview: "",
              genres: "",
              runtime: "",
              release_date: item.Year || "",
              vote_average: 0,
            });
          }
          return uniqueResults;
        }
      }
    } catch (error) {
      console.error("OMDB search error, falling back:", error);
    }
  }

  // 2. Fallback: Search the DB media_cache first
  try {
    const cached = await dbQuery(
      "SELECT * FROM public.media_cache WHERE title ILIKE $1 ORDER BY created_at DESC LIMIT 5",
      [`%${query}%`]
    );
    if (cached.rows.length > 0) {
      return cached.rows.map((row: any) => ({
        imdb_id: row.imdb_id,
        title: row.title,
        type: row.type as "MOVIE" | "TV",
        poster: row.poster,
        overview: row.overview || "",
        genres: row.genres || "",
        runtime: row.runtime || "",
        release_date: row.release_date || "",
        vote_average: parseFloat(row.vote_average) || 0,
      }));
    }
  } catch (dbErr) {
    console.error("Failed to read media_cache during search:", dbErr);
  }

  // 3. Fallback: Query Gemini API
  try {
    const prompt = `You are a movie search engine. Search for movies or TV shows matching the query: '${query}'. Return a JSON array of up to 5 matches. Each match must be a JSON object with keys:
- imdb_id: a unique id starting with 'gemini-' followed by a clean URL-friendly name (e.g. 'gemini-silo-tv-series')
- title
- type: 'MOVIE' or 'TV'
- poster: use a known image URL if available, or null
- overview
- genres: comma-separated string of genres (e.g. 'Drama, Sci-Fi')
- runtime: e.g. '60 min'
- release_date: release year as a string (e.g. '2023')
- vote_average: rating out of 10 as a number

Return ONLY the JSON array. Do not include markdown code block formatting.`;

    const geminiResults = await queryGemini(prompt);
    if (Array.isArray(geminiResults)) {
      const parsedResults: OMDBMedia[] = [];

      for (const item of geminiResults) {
        const mediaItem: OMDBMedia = {
          imdb_id: item.imdb_id || `gemini-${slugify(item.title || query)}`,
          title: item.title || query,
          type: item.type === "TV" ? "TV" : "MOVIE",
          poster: item.poster || null,
          overview: item.overview || "",
          genres: item.genres || "Unknown Genre",
          runtime: item.runtime || "Unknown Runtime",
          release_date: item.release_date || "",
          vote_average: Number(item.vote_average) || 0,
        };

        parsedResults.push(mediaItem);

        // Store result in public.media_cache
        try {
          await dbQuery(
            `INSERT INTO public.media_cache (imdb_id, title, type, poster, overview, genres, runtime, release_date, vote_average)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
             ON CONFLICT (imdb_id) DO UPDATE
             SET title = EXCLUDED.title, type = EXCLUDED.type, poster = EXCLUDED.poster, overview = EXCLUDED.overview, genres = EXCLUDED.genres, runtime = EXCLUDED.runtime, release_date = EXCLUDED.release_date, vote_average = EXCLUDED.vote_average`,
            [
              mediaItem.imdb_id,
              mediaItem.title,
              mediaItem.type,
              mediaItem.poster,
              mediaItem.overview,
              mediaItem.genres,
              mediaItem.runtime,
              mediaItem.release_date,
              mediaItem.vote_average,
            ]
          );
        } catch (dbErr) {
          console.error("Failed to insert Gemini search results to media_cache:", dbErr);
        }
      }

      return parsedResults;
    }
  } catch (geminiErr) {
    console.error("Gemini search query fallback failed:", geminiErr);
  }

  return [];
}

/**
 * Fetches detail metadata for a specific media item by its IMDb ID.
 */
export async function getMediaDetailsRaw(imdbId: string): Promise<OMDBMedia | null> {
  if (!imdbId) return null;

  // 1. If ID is synthetic (starts with gemini-), fetch from public.media_cache
  if (imdbId.startsWith("gemini-")) {
    try {
      const cached = await dbQuery("SELECT * FROM public.media_cache WHERE imdb_id = $1", [imdbId]);
      if (cached.rows.length > 0) {
        const row = cached.rows[0];
        return {
          imdb_id: row.imdb_id,
          title: row.title,
          type: row.type as "MOVIE" | "TV",
          poster: row.poster,
          overview: row.overview || "",
          genres: row.genres || "",
          runtime: row.runtime || "",
          release_date: row.release_date || "",
          vote_average: parseFloat(row.vote_average) || 0,
        };
      }
    } catch (dbErr) {
      console.error("Failed to fetch cached details for synthetic ID:", dbErr);
    }
  }

  // 2. Try OMDB first for standard IDs
  if (API_KEY && API_KEY !== "MOCK_OMDB_KEY" && !imdbId.startsWith("gemini-")) {
    const url = `${BASE_URL}/?apikey=${API_KEY}&i=${imdbId}&plot=full`;
    try {
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (data.Response === "True") {
          const isMovie = data.Type === "movie";
          const mediaItem: OMDBMedia = {
            imdb_id: data.imdbID,
            title: data.Title,
            type: isMovie ? ("MOVIE" as const) : ("TV" as const),
            poster: data.Poster !== "N/A" ? data.Poster : null,
            overview: data.Plot || "",
            genres: data.Genre || "Unknown Genre",
            runtime: data.Runtime || "Unknown Runtime",
            release_date: data.Released || data.Year || "",
            vote_average: data.imdbRating ? parseFloat(data.imdbRating) : 0,
          };

          // Cache standard OMDb details
          try {
            await dbQuery(
              `INSERT INTO public.media_cache (imdb_id, title, type, poster, overview, genres, runtime, release_date, vote_average)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
               ON CONFLICT (imdb_id) DO UPDATE
               SET title = EXCLUDED.title, type = EXCLUDED.type, poster = EXCLUDED.poster, overview = EXCLUDED.overview, genres = EXCLUDED.genres, runtime = EXCLUDED.runtime, release_date = EXCLUDED.release_date, vote_average = EXCLUDED.vote_average`,
              [
                mediaItem.imdb_id,
                mediaItem.title,
                mediaItem.type,
                mediaItem.poster,
                mediaItem.overview,
                mediaItem.genres,
                mediaItem.runtime,
                mediaItem.release_date,
                mediaItem.vote_average,
              ]
            );
          } catch (dbErr) {
            console.error("Failed to cache OMDb details in media_cache:", dbErr);
          }

          return mediaItem;
        }
      }
    } catch (error) {
      console.error(`OMDB details fetch error for ${imdbId}, falling back:`, error);
    }
  }

  // 3. Fallback: Search the DB media_cache
  try {
    const cached = await dbQuery("SELECT * FROM public.media_cache WHERE imdb_id = $1", [imdbId]);
    if (cached.rows.length > 0) {
      const row = cached.rows[0];
      return {
        imdb_id: row.imdb_id,
        title: row.title,
        type: row.type as "MOVIE" | "TV",
        poster: row.poster,
        overview: row.overview || "",
        genres: row.genres || "",
        runtime: row.runtime || "",
        release_date: row.release_date || "",
        vote_average: parseFloat(row.vote_average) || 0,
      };
    }
  } catch (dbErr) {
    console.error("Failed to read media_cache during details query:", dbErr);
  }

  // 4. Fallback: Fetch details from Gemini
  try {
    const prompt = `You are a movie database. Retrieve details for the movie/TV show with IMDb ID or title identifier '${imdbId}'. Return a single JSON object with keys:
- imdb_id: '${imdbId}'
- title
- type: 'MOVIE' or 'TV'
- poster: use a known image URL if available, or null
- overview
- genres: comma-separated string of genres
- runtime: e.g. '120 min'
- release_date: release year as a string (e.g. '2024')
- vote_average: rating out of 10 as a number

Return ONLY the JSON object. Do not include markdown code block formatting.`;

    const item = await queryGemini(prompt);
    if (item && item.title) {
      const mediaItem: OMDBMedia = {
        imdb_id: imdbId,
        title: item.title,
        type: item.type === "TV" ? "TV" : "MOVIE",
        poster: item.poster || null,
        overview: item.overview || "",
        genres: item.genres || "Unknown Genre",
        runtime: item.runtime || "Unknown Runtime",
        release_date: item.release_date || "",
        vote_average: Number(item.vote_average) || 0,
      };

      // Cache details in media_cache
      try {
        await dbQuery(
          `INSERT INTO public.media_cache (imdb_id, title, type, poster, overview, genres, runtime, release_date, vote_average)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (imdb_id) DO UPDATE
           SET title = EXCLUDED.title, type = EXCLUDED.type, poster = EXCLUDED.poster, overview = EXCLUDED.overview, genres = EXCLUDED.genres, runtime = EXCLUDED.runtime, release_date = EXCLUDED.release_date, vote_average = EXCLUDED.vote_average`,
          [
            mediaItem.imdb_id,
            mediaItem.title,
            mediaItem.type,
            mediaItem.poster,
            mediaItem.overview,
            mediaItem.genres,
            mediaItem.runtime,
            mediaItem.release_date,
            mediaItem.vote_average,
          ]
        );
      } catch (dbErr) {
        console.error("Failed to insert Gemini details to media_cache:", dbErr);
      }

      return mediaItem;
    }
  } catch (geminiErr) {
    console.error(`Gemini details retrieval failed for ID ${imdbId}:`, geminiErr);
  }

  return null;
}

// Wrap in unstable_cache for server-side caching of queries
export const getMediaDetails = (imdbId: string) => {
  return unstable_cache(
    () => getMediaDetailsRaw(imdbId),
    [`omdb-details-${imdbId}`],
    { revalidate: 86400 } // Cache details for 24 hours
  )();
};

