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
	