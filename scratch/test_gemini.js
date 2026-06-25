async function testGeminiSearch() {
  const apiKey = process.env.GEMINI_API_KEY || "";

  
  // Test both 2.5-flash and 1.5-flash models
  const models = ["gemini-2.5-flash", "gemini-1.5-flash"];

  for (const model of models) {
    console.log(`\nTesting model: ${model}...`);
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    const query = "Silo show";
    const prompt = `You are a movie search engine. Search for movies or TV shows matching the query: '${query}'. Return a JSON array of up to 5 matches. Each match must be a JSON object with keys:
- imdb_id: a unique id starting with 'gemini-' followed by a clean URL-friendly name
- title
- type: 'MOVIE' or 'TV'
- poster: use a known image URL if available, or null
- overview
- genres: comma-separated string of genres
- runtime: e.g. '60 min'
- release_date: release year as a string (e.g. '2023')
- vote_average: rating out of 10 as a number`;

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: prompt }]
          }],
          generationConfig: {
            responseMimeType: "application/json"
          }
        })
      });
      
      console.log(`${model} Status:`, response.status);
      const text = await response.text();
      try {
        const data = JSON.parse(text);
        if (response.ok) {
          console.log(`${model} Response Success:`, data.candidates?.[0]?.content?.parts?.[0]?.text);
        } else {
          console.log(`${model} Error JSON:`, JSON.stringify(data, null, 2));
        }
      } catch {
        console.log(`${model} Raw text response:`, text);
      }
    } catch (e) {
      console.error(`${model} Fetch error:`, e.message);
    }
  }
}

testGeminiSearch().catch(console.error);
