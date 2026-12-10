# 1. Chạy với cấu hình tối ưu RAM (Lệnh bạn cần)
op-run:
	npx nx serve PHOTOTAK --poll=5000

# 2. Chạy bình thường (khi bạn có dư RAM và muốn build nhanh nhất có thể)
run:
	npx nx serve NEXT.Retail

# 3. Build để deploy (dùng cho môi trường sản phẩm)
build:
	npx nx build PHOTOTAK --prod

reset:
	npx nx reset

struct:
	powershell -NoProfile -Command "Get-ChildItem -Recurse -File -Force | Where-Object { $_.FullName -notmatch '\\(node_modules|dist|build|out|coverage|\.nx|\.angular|\.git|\.vscode|\.idea|\.cache|tmp|temp|bin|obj|Debug|Release|storybook-static)(\\|$)' -and $_.Extension -in '.ts','.tsx','.js','.jsx','.html','.scss','.css','.sass','.less','.json','.xml','.svg' -and $_.Name -notmatch '(^|\.)(spec|test|stories|mock|mock-data|generated|gen)\.' -and $_.Name -notmatch '^(package-lock|pnpm-lock|yarn\.lock|bun\.lockb?|angular\.json|nx\.json|tsconfig.*|eslint.*|prettier.*|jest.*|vitest.*|karma.*|webpack.*|vite\.config.*|proxy\.config.*)' } | ForEach-Object { $_.FullName } | Out-File structure.txt -Encoding utf8"
	