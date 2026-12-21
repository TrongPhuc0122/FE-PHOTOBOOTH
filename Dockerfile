FROM node:22-bookworm-slim AS build

ARG APP_NAME

ARG BASE_HREF

WORKDIR /app

COPY package*.json ./

RUN npm ci --no-audit --no-fund

COPY . .

RUN npx nx build $APP_NAME --baseHref $BASE_HREF

FROM nginx:stable-alpine AS runtime

ARG APP_NAME

COPY --from=build /app/dist/apps/$APP_NAME/browser /etc/nginx/html

COPY --from=build /app/apps/$APP_NAME/nginx.template.conf /etc/nginx/templates/nginx.template.conf

COPY --from=build /app/apps/$APP_NAME/entrypoint.sh /entrypoint.sh

RUN sed -i 's/\r$//' /entrypoint.sh /etc/nginx/templates/nginx.template.conf \
	&& chmod +x /entrypoint.sh

ENTRYPOINT ["/entrypoint.sh"]

CMD ["nginx", "-g", "daemon off;"]

EXPOSE 80
