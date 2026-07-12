# Frontend Dockerfile — multi-stage development setup
FROM node:20-slim

# Set working directory inside container
WORKDIR /app

# Copy package files first to leverage Docker layer caching
COPY package.json package-lock.json ./

# Install all dependencies (including devDependencies for Vite/Tailwind)
RUN npm ci

# Copy application source files
COPY . .

# Expose Vite's default dev server port
EXPOSE 5173

# Start the Vite dev server, binding to all interfaces so Docker can forward the port
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
