FROM node:22-alpine AS builder

WORKDIR /usr/src/app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /usr/src/app
COPY package*.json ./
RUN npm install --production
COPY --from=builder /usr/src/app/dist ./dist

# Install Oracle Instant Client dependencies if needed (thin mode used by default)
# RUN apk add --no-cache libaio

EXPOSE 5000
CMD ["npm", "start"]
