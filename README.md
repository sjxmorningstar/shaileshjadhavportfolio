# Shailesh Jadhav — Data Engineer

[View the portfolio](https://shaileshjadhavportfolio.netlify.app) · [LinkedIn](https://www.linkedin.com/in/shailesh-jadhav-8b2248250/)

I work with Microsoft Fabric, Azure, SQL and Python in Pune, India. This is my personal portfolio, with three interactive project demos and a two-level brick breaker.

## Try the demos

- **Retail sales analytics** — Compare the results of two rules for handling missing customer IDs. On this sample day, excluding guest purchases drops revenue by ₹2,695. Inspect the rejected rows and the SQL behind the totals.
- **Fake news detection** — Type a headline to see how a count vectorizer turns text into features. The demo covers the text processing step and makes no prediction about a headline’s accuracy.
- **SkillSwap** — Choose a skill to teach and a skill to learn. The prototype finds reciprocal matches in a set of fictional profiles.

## Run locally

The site uses plain HTML, CSS and JavaScript. From the repository root, run the following command and open [localhost](http://localhost:8000).

```sh
python -m http.server 8000 --directory dist
```

Netlify serves the `dist` folder directly. The publish directory and response headers are set in `netlify.toml`. No build command or environment variables are needed.

## Files

- `dist/index.html` and `dist/site.css` contain the content and responsive layout.
- `dist/site.js` handles the opening animation, navigation and portrait effect.
- `dist/sample.js` and `dist/demos.js` contain the sample data and demo logic.
- `dist/game.js` handles the game, keyboard controls and touch input.

The bundled Poppins, Inter and DM Mono fonts include their Open Font License files in `dist/assets/fonts`.
