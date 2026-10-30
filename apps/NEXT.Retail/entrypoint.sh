#!/bin/sh

if [ -z "$API_URL" ]; then
  echo "API_URL environment variable is not set. Using default value."
  export API_URL="http://127.0.0.1:5000"
else
  echo "Using API_URL from environment variable: $API_URL"
fi

if [ -z "$APP_NAME" ]; then
  echo "APP_NAME environment variable is not set. Using default value."
  export APP_NAME="NEXT ERP"
else
  echo "Using APP_NAME from environment variable: $APP_NAME"
fi

if [ -z "$BASE_HREF" ] || [ "$BASE_HREF" = "/" ]; then
  echo "BASE_HREF is not set or is root. Defaulting to empty"
  BASE_HREF=""
else
  echo "Using BASE_HREF from environment variable: $BASE_HREF"
  BASE_HREF=$(echo "$BASE_HREF" | sed 's:^/*::;s:/*$::')
  BASE_HREF="/$BASE_HREF"
fi

export BASE_HREF #for envsubst
CLEAN_BASE_HREF=$(echo "$BASE_HREF" | sed 's:^/*::;s:/*$::')

for LANG in vi en; do
  TARGET_DIR="/etc/nginx/html/$LANG"
  NGSW_FILE="$TARGET_DIR/ngsw.json"
  FULL_BASE_HREF="/$CLEAN_BASE_HREF/$LANG"

  echo "Processing language: $LANG"

  if [ -z "$CLEAN_BASE_HREF" ]; then
    FULL_BASE_HREF="/$LANG"
  else
    FULL_BASE_HREF="/$CLEAN_BASE_HREF/$LANG"
  fi

  echo "Using FULL_BASE_HREF: $FULL_BASE_HREF"

  # Patch <title>
  sed -i "s|<title>.*</title>|<title>$APP_NAME</title>|g" "$TARGET_DIR/index.html"

  # Patch base href in index.html
  sed -i "s|<base href=\"[^\"]*\"|<base href=\"$FULL_BASE_HREF/\"|g" "$TARGET_DIR/index.html"
    
  # Patch relative asset paths in styles
  sed -i "s|url(/|url($FULL_BASE_HREF/|g" "$TARGET_DIR"/styles-*.css

  # Patching ngsw.json path
  # sed -i "s|\"/$LANG/|\"$FULL_BASE_HREF/|g" "$NGSW_FILE"

  envsubst < "$TARGET_DIR/config.template.json" > "$TARGET_DIR/config.json"
done

envsubst '$BASE_HREF' < /etc/nginx/templates/nginx.template.conf > /etc/nginx/conf.d/default.conf

exec "$@"