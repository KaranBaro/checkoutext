FROM node:20-alpine
RUN apk add --no-cache openssl

EXPOSE 3000
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json* ./
COPY extensions/checkout-ext-upsell/package.json extensions/checkout-ext-upsell/
COPY extensions/checkout-ext-offers/package.json extensions/checkout-ext-offers/
COPY extensions/checkout-ext-message/package.json extensions/checkout-ext-message/
COPY extensions/checkout-ext-banner/package.json extensions/checkout-ext-banner/
COPY extensions/checkout-ext-discount/package.json extensions/checkout-ext-discount/

RUN npm ci --omit=dev && npm cache clean --force

COPY . .
RUN npx prisma generate && npm run build

# Applies database migrations, then starts the server on $PORT (Render sets it).
CMD ["npm", "run", "docker-start"]
