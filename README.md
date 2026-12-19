# Izhar Rahman | Mechanical Engineering

The portfolio is served from the root of the main branch at https://irrahman4-dotcom.github.io/.

- Edit index.html for the home page, research, experience and project summaries.
- Each project has a separate HTML page at the repository root.
- style.css controls the layout. ui.js handles navigation, filtering and expanded model views.
- viewer.js displays the 3D models. heat.js runs the heat diffusion demo on solver.html.
- studies.js switches the Formula 1 plots and computes the line follower's single-step motor commands.
- lab.js runs the interactive PID response and front wing geometry demonstrations. Izhar-Rahman-Resume.pdf is the public one-page résumé.
- fonts/, img/, models/ and vendor/ contain the local assets and libraries.

No build step is required. To test locally, run `python -m http.server 8000` in the repository root and open http://localhost:8000/. Use a local web server to enable the interactive 3D models.
