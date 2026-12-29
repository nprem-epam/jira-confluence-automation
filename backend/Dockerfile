FROM node:26.15.1-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
COPY migrations ./migrations
COPY tests ./tests

ENV PORT=3000
EXPOSE 3000

CMD ["npm", "run", "dev"]
