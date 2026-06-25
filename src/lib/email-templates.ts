export function getEmailTemplate({
  title,
  message,
  imageUrl,
  buttonText,
  buttonUrl,
}: {
  title: string;
  message: string;
  imageUrl?: string | null;
  buttonText: string;
  buttonUrl: string;
}) {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>${title}</title>
        <style>
          body {
            background-color: #0b071e;
            color: #ffffff;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            margin: 0;
            padding: 40px 20px;
          }
          .container {
            max-width: 600px;
            margin: 0 auto;
            background-color: #2A1B5D;
            border-radius: 24px;
            border: 1px solid rgba(255, 255, 255, 0.1);
            overflow: hidden;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
          }
          .header {
            padding: 30px;
            text-align: center;
            border-bottom: 1px solid rgba(255, 255, 255, 0.05);
            background: linear-gradient(135deg, #2A1B5D 0%, #161032 100%);
          }
          .logo {
            font-size: 28px;
            font-weight: 800;
            color: #ffffff;
            text-decoration: none;
            letter-spacing: 1px;
          }
          .logo-span {
            color: #00F5D4;
          }
          .content {
            padding: 40px 30px;
            text-align: center;
          }
          .title-text {
            font-size: 22px;
            font-weight: 800;
            margin-top: 0;
            margin-bottom: 20px;
            color: #ffffff;
          }
          .message {
            font-size: 15px;
            line-height: 1.6;
            color: #d1d5db;
            margin-bottom: 30px;
          }
          .media-card {
            display: inline-flex;
            align-items: center;
            gap: 15px;
            background-color: rgba(22, 16, 50, 0.5);
            border: 1px solid rgba(255, 255, 255, 0.05);
            padding: 15px;
            border-radius: 16px;
            margin-bottom: 30px;
            text-align: left;
            width: 100%;
            box-sizing: border-box;
          }
          .media-poster {
            width: 60px;
            height: 90px;
            object-fit: cover;
            border-radius: 8px;
            background-color: #0b071e;
          }
          .media-info {
            flex: 1;
            min-width: 0;
          }
          .media-title {
            font-weight: 850;
            font-size: 15px;
            margin: 0 0 5px 0;
            color: #ffffff;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
          .media-meta {
            font-size: 12px;
            color: #9ca3af;
            font-weight: 600;
            margin: 0;
          }
          .button-container {
            margin-top: 10px;
            margin-bottom: 10px;
          }
          .button {
            display: inline-block;
            background: linear-gradient(90deg, #00BBF9 0%, #9B5DE5 100%);
            color: #ffffff !important;
            font-weight: 800;
            font-size: 14px;
            text-decoration: none;
            padding: 16px 32px;
            border-radius: 16px;
            box-shadow: 0 4px 15px rgba(0, 187, 249, 0.3);
            text-align: center;
          }
          .footer {
            padding: 20px 30px;
            text-align: center;
            font-size: 11px;
            color: #9ca3af;
            border-top: 1px solid rgba(255, 255, 255, 0.05);
            background-color: rgba(22, 16, 50, 0.3);
          }
          .footer a {
            color: #00BBF9;
            text-decoration: none;
            font-weight: 600;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <a href="${buttonUrl}" class="logo">Binge<span class="logo-span">lyyy</span></a>
          </div>
          <div class="content">
            <h2 class="title-text">${title}</h2>
            <p class="message">${message}</p>
            
            ${imageUrl ? `
              <div class="media-card">
                <img src="${imageUrl}" class="media-poster" alt="Poster" />
                <div class="media-info">
                  <p class="media-title">${title}</p>
                  <p class="media-meta">Bingelyyy Recommendations</p>
                </div>
              </div>
            ` : ''}
            
            <div class="button-container">
              <a href="${buttonUrl}" class="button">${buttonText}</a>
            </div>
          </div>
          <div class="footer">
            <p>Sent with 🍿 from Bingelyyy.</p>
            <p>To stop receiving these emails, adjust your <a href="${buttonUrl.split('/watchlists')[0]}/settings">Notification Settings</a>.</p>
          </div>
        </div>
      </body>
    </html>
  `;
}
