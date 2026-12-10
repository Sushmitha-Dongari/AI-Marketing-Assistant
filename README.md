# AI Marketing Assistant

A simple MERN stack web app built to audit product websites for SEO and AI search readiness. You enter a product website URL, and the app crawls the homepage along with a few internal pages, checks five core SEO metrics, calculates an overall score out of 100, and uses Google Gemini to suggest a prioritized weekly action list for a marketing team.

## What It Checks
1. **Title & Meta Description:** Checks if `<title>` (30–60 characters) and `<meta name="description">` (70–160 characters) are present and properly sized on each crawled page.
2. **Broken Internal Links:** Finds internal links on the site that return HTTP 4xx or 5xx errors.
3. **AI Search Bot Access:** Reads `/robots.txt` to see whether bots like `OAI-SearchBot` (ChatGPT), `PerplexityBot`, and `Googlebot` are allowed to crawl the site.
4. **Image Alt-Text Coverage:** Calculates the percentage of `<img>` tags that include descriptive `alt` text.
5. **Main Heading & Social Preview Tags:** Checks for a single `<h1>` tag per page along with `og:title` and `og:image` tags for clean link previews.

## Tech Stack
- **Frontend:** React (Vite) and Axios
- **Backend:** Node.js, Express, Cheerio, and Axios
- **Database:** MongoDB (Mongoose)
- **AI Integration:** Google Gemini API (`@google/genai`)
- **Testing:** Jest and Supertest

## How It Works
The backend crawler (`backend/src/services/crawler.js`) fetches the HTML of the given URL and up to five internal links, computes all five metrics, and calculates a deterministic score (20 points per metric). That verified report is then passed to Gemini (`backend/src/services/aiAdvisor.js`) to generate 3 to 5 plain-English action items without changing any numbers. Completed reports are saved in MongoDB so recent audits appear on the dashboard.

## To execute after installing required dependencies
cd backend
npm run dev

cd frontend
npm run dev
