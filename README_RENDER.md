Quick Render deployment guide

1) Connect your GitHub repository to Render (https://dashboard.render.com)

2) Create a new Web Service
- Environment: `Docker`
- Name: `maac-backend` (or your choice)
- Branch: `main`
- Dockerfile Path: `backend/Dockerfile`

3) Build & Runtime notes
- The `backend/Dockerfile` installs Python dependencies from `backend/requirements.txt` and runs `uvicorn main:app` on port `8000`.
- If you need SUMO or GPU support for PyTorch, choose an instance with more resources and update the Dockerfile to install SUMO or use a GPU base image. Contact me if you want a SUMO-enabled Dockerfile.

4) Environment variables
- Add any secret keys, dataset paths, or runtime flags via Render's Environment > Environment Variables.

5) Frontend
- Deploy the frontend separately (Vercel recommended) or serve static frontend from a Render static site. The frontend in this repo is in `frontend/`.

6) Troubleshooting
- If the build fails due to large artifacts, ensure `venv` and `node_modules` are not in the repo (they are in `.gitignore` and `.dockerignore`).
- For large model files or datasets, use external storage or `git-lfs` and enable LFS on Render.
