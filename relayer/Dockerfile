# Use Node.js LTS version
FROM node:18-slim

# Install sqlite3 dependencies (needed for the persistence layer)
RUN apt-get update && apt-get install -y python3 make g++ sqlite3 && rm -rf /var/lib/apt/lists/*

# Set the working directory
WORKDIR /usr/src/app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install

# Copy the rest of the relayer code
COPY . .

# Create a directory for the database volume
RUN mkdir -p ./data

# Start the relayer
CMD ["node", "src/index.js"]