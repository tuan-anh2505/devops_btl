# Báo cáo bài tập lớn DevOps — VIMARU News Portal

> **Cách dùng mẫu**  
> Thay các ô `[…]` bằng thông tin, ảnh và kết quả thực tế. Mọi giá trị ở cột “Mong đợi” chỉ dùng để đối chiếu. Chỉnh sơ đồ theo cấu hình đã triển khai. Chèn ảnh có chú thích ngay trong từng mốc để nộp một báo cáo duy nhất. Che mật khẩu, giá trị `JWT_SECRET`, JWT, khóa SSH riêng và thông tin nhạy cảm trên ảnh. Bỏ đoạn hướng dẫn này trước khi nộp.

## 1. Thông tin chung

| Nội dung | Thông tin của nhóm |
|---|---|
| Lớp, nhóm, ngày báo cáo | […] |
| Kho mã nguồn GitHub | [Dán đường dẫn đến repo] |
| Phiên bản trình diễn | [Nhánh, mã commit hoặc tag] |
| Demo online | [Địa chỉ tên miền hoặc “Không thực hiện Mốc 5”] |
| Phạm vi đã hoàn thành | [Các mốc và nội dung nâng cao đã kiểm tra] |

| Họ tên | Mã sinh viên | Tài khoản GitHub | Công việc và liên kết minh chứng |
|---|---|---|---|
| […] | […] | […] | [PR, commit, review hoặc minh chứng triển khai] |
| […] | […] | […] | […] |

## 2. Mục tiêu và kiến trúc

Nhóm triển khai ứng dụng tin tức có sẵn qua các bước quản lý mã nguồn, đóng gói và vận hành trên Windows và Linux. Phạm vi bài tập tập trung vào quy trình DevOps. [Nêu những thay đổi cấu hình hoặc sửa lỗi tích hợp đã thực hiện, nếu có.]

| Dịch vụ | Trách nhiệm | Điểm kiểm tra khi chạy trực tiếp bằng Node.js |
|---|---|---|
| `frontend` | React hiển thị tin, thông tin trường và trang quản trị. Trình duyệt gọi API qua HTTP. | `http://localhost:3000/`, `/tin-tuc`, `/admin` |
| `backend` | Express đọc `pages.json` và đọc/ghi `news.json`. Chỉ dịch vụ này truy cập dữ liệu JSON. | `http://localhost:4000/api/health` |
| `auth-service` | Kiểm tra mật khẩu quản trị rồi cấp JWT có thời hạn. | `http://localhost:5000/api/health` |

**Sơ đồ triển khai Docker mẫu**

```text
Trình duyệt → http://localhost:8080 → Nginx trong frontend
                                      ├─ /                → React
                                      ├─ /api/news        → backend:4000/api/news  → news.json
                                      ├─ /api/pages       → backend:4000/api/pages → pages.json
                                      ├─ /api/health      → backend:4000/api/health
                                      ├─ /api/auth/login  → auth-service:5000/api/auth/login
                                      └─ /api/auth/health → auth-service:5000/api/health
```

Khi đăng nhập thành công, giao diện lưu JWT trong `sessionStorage` với tên `vimaru-admin-jwt`. Khi người quản trị thêm, sửa hoặc xóa tin, giao diện gửi `Authorization: Bearer <JWT>`. Backend tự xác minh chữ ký và hạn dùng bằng `JWT_SECRET` dùng chung với auth-service. Hai dịch vụ phải có cùng giá trị khóa. Đọc tin công khai không cần đăng nhập.

**Cấu hình của nhóm** — [Điền URL, cổng, đường dẫn proxy, vị trí lưu dữ liệu và cách cấp biến môi trường. Đính kèm ảnh cấu hình đã ẩn bí mật.]

## 3. Minh chứng theo mốc

Đề dành 1 điểm cho mỗi mốc từ 0 đến 4, 2 điểm cho báo cáo và 3 điểm cho bảo vệ. Mốc 5 tùy chọn được cộng 1 điểm. Phần nâng cao được cộng tối đa 2 điểm. Điểm cuối cùng tối đa 10 theo trang 3 của đề.

### Mốc 0 — Chạy trực tiếp bằng Node.js

**Môi trường** — [Hệ điều hành, phiên bản Node.js, npm, mã commit, cổng thực tế.]

| Thao tác | Mong đợi | Kết quả và hình minh chứng |
|---|---|---|
| Chạy backend và gọi `GET /api/health` | HTTP 200, đúng tên `vimaru-news-backend` | […] |
| Chạy frontend và thực hiện `npm run build` trong thư mục frontend | Giao diện mở được, build tạo thư mục `dist` | […] |
| Mở trang chủ, xem Network và đối chiếu một tiêu đề tin | Dữ liệu từ `GET /api/news` khớp tiêu đề trên màn hình | [Ghi rõ tiêu đề đối chiếu] |
| Chạy auth-service và kiểm tra đăng nhập nếu nhóm đã thử | HTTP 200 từ `POST /api/auth/login` với mật khẩu đúng | [Chỉ chụp đường dẫn và trạng thái] |

**Hình M0** — [Chèn ảnh terminal, trình duyệt và Network. Ghi rõ từng ảnh chứng minh điều gì.]

### Mốc 1 — Làm việc nhóm trên GitHub

**Hình M1.1** — [Cấu trúc ba thư mục, nội dung `.gitignore` và lịch sử commit theo phần việc. Nêu cách loại `node_modules`, `dist` và `.env` khỏi Git.]

| Pull Request và nhánh | Tác giả, nội dung, commit | Người review và nội dung góp ý | Duyệt và merge |
|---|---|---|---|
| [Link PR đưa mã nguồn lên] | […] | […] | [Thời điểm duyệt, thời điểm merge, nhánh đích] |
| [Link PR khác nếu có] | […] | […] | […] |

**Hình M1.2** — [Chèn lịch sử PR thể hiện review và phê duyệt trước khi merge vào nhánh chính.]

### Mốc 2 — Đóng gói bằng Docker

| Dịch vụ | Dockerfile, tên image và tag | Lệnh build, lệnh chạy thử độc lập | Kết quả thực tế |
|---|---|---|---|
| Frontend | […] | […] | [Trang HTML hoặc tệp tĩnh trả về] |
| Backend | […] | […] | [Mã HTTP và tên dịch vụ ở endpoint health] |
| Auth-service | […] | […] | [Mã HTTP và tên dịch vụ ở endpoint health] |

**Hình M2.1** — [Chèn ảnh các Dockerfile và kết quả chạy thử từng image. Mô tả cách frontend tìm được dịch vụ API khi thử riêng.]

**Hình M2.2** — [Chèn phần cấu hình `docker-compose.yml` liên quan, lệnh khởi động và kết quả `docker compose ps`. Nêu cổng nào công bố ra máy chủ, các tên dịch vụ trong mạng Compose và cách duy trì dữ liệu JSON.]

**Kiểm tra giao tiếp qua giao diện Docker** — [Ghi URL và mã commit đã thử. Chỉ sử dụng tin do nhóm tạo riêng để thử sửa, xóa.]

| Tình huống thử | Mong đợi | Kết quả và hình minh chứng |
|---|---|---|
| Gọi `GET /api/health` và `GET /api/auth/health` | HTTP 200, hai tên dịch vụ khác nhau | […] |
| Mở trang danh sách và chi tiết tin | HTTP 200, hiển thị dữ liệu từ backend | […] |
| Gọi `POST /api/news` thiếu JWT | HTTP 401 | […] |
| Đăng nhập sai rồi đăng nhập đúng | HTTP 401 rồi 200 từ auth-service | […] |
| Tạo tin có tiêu đề và nội dung riêng | HTTP 201, đọc lại được tin | [Tiêu đề thử và ID] |
| Sửa tin vừa tạo | HTTP 200, nội dung mới hiển thị sau khi tải lại | […] |
| Nếu kiểm tra lưu trữ, tạo lại container với cùng volume | Tin thử vẫn còn trước khi xóa | […] |
| Xóa đúng tin thử | HTTP 200, tin biến mất khỏi danh sách | […] |

**Hình M2.3** — [Chèn ảnh Network cùng màn hình kết quả. Chỉ hiển thị phương thức, URL và mã trạng thái, tránh chụp token hoặc dữ liệu đăng nhập.]

### Mốc 3 — Chạy Docker trên Windows

**Thiết lập và thao tác** — [Phiên bản Windows, Docker Desktop, Docker Engine, Compose, terminal dùng để chạy, đường dẫn repo, mã commit và lệnh đã chạy.]

**Hình M3.1** — [Terminal Windows thể hiện môi trường và trạng thái ba container.]

**Hình M3.2** — [Ứng dụng, URL thực tế và một thao tác quản trị trên Windows. Ghi kết quả và dẫn đến dòng kiểm thử ở Mốc 2 nếu dùng chung minh chứng.]

### Mốc 4 — Chạy Docker trên Linux và đối chiếu

**Thiết lập và thao tác** — [Bản phân phối, WSL2 hay máy ảo, kết quả `cat /etc/os-release`, vị trí Docker Engine, thư mục làm việc, mã commit và lệnh đã chạy.]

**Hình M4.1** — [Terminal Linux thể hiện môi trường, phiên bản Docker/Compose và trạng thái ba dịch vụ sau khi khởi chạy.]

**Hình M4.2** — [Kết quả gọi API từ Linux, giao diện và thao tác quản trị. Nêu rõ trình duyệt mở từ máy nào.]

| Tiêu chí | Windows | Linux | Nhận xét dựa trên kết quả đo |
|---|---|---|---|
| Commit, phiên bản Engine và Compose | […] | […] | [Hai môi trường có dùng chung Docker Engine không?] |
| Đường dẫn, xuống dòng và quyền ghi dữ liệu | […] | […] | […] |
| Cổng, địa chỉ đã truy cập và ánh xạ mạng | […] | […] | […] |
| Danh sách tin và đăng nhập | […] | […] | […] |
| Thêm, sửa, xóa tin và dữ liệu sau khởi động lại | […] | […] | […] |

Nếu dùng Docker Desktop tích hợp WSL2, ghi rõ khi hai terminal cùng điều khiển một Docker Engine. Ghi lại lần thực sự khởi chạy từ Linux và phân biệt với việc chỉ xem các container Windows đã tạo.

### Mốc 5 — VPS và tên miền thật, tùy chọn

**Tình trạng** — [Không thực hiện hoặc ghi ngày triển khai, tên miền, hệ điều hành VPS và phiên bản đã đưa lên máy chủ.]

| Minh chứng khi có triển khai | Nội dung và kết quả |
|---|---|
| Hình M5.1 | [Ba dịch vụ trên VPS và cấu hình công bố ứng dụng] |
| Hình M5.2 | [Bản ghi DNS, kết quả phân giải tên miền và đích dự kiến] |
| Hình M5.3 | [Truy cập bằng tên miền từ thiết bị ngoài VPS, ví dụ điện thoại dùng 4G, kèm thời điểm và kết quả tải tin] |
| Duy trì đến buổi bảo vệ | [Người theo dõi, thời hạn VPS/tên miền, lần kiểm tra gần nhất và cách phục hồi] |

### Phần nâng cao, nếu có

| Nội dung | Nhóm đã cấu hình gì? | Minh chứng chạy thực tế |
|---|---|---|
| CI/CD | [Sự kiện kích hoạt, các bước đã tự động hóa] | [Liên kết lần chạy, commit, kết quả kiểm thử hoặc triển khai] |
| Reverse proxy và HTTPS | [Quy tắc định tuyến, cấp và gia hạn chứng chỉ nếu có] | [Yêu cầu đi qua proxy, tên miền và chứng chỉ hợp lệ nếu có] |
| Giám sát hoặc logging | [Cách thu thập, xem log hoặc theo dõi sức khỏe dịch vụ] | [Ví dụ phát hiện và xác minh một sự kiện thực tế] |

## 4. Khó khăn và cách khắc phục

Ghi lại sự cố nhóm thực sự gặp. Có thể dùng hai tình huống dưới đây nếu khớp với nhật ký của nhóm.

| Hiện tượng | Dấu hiệu để kết luận nguyên nhân | Cách xử lý đã áp dụng | Cách kiểm tra lại và kết quả |
|---|---|---|---|
| `ENOENT`, đường dẫn lặp `frontend/frontend` | [Thư mục hiện tại và tham số `--prefix`] | […] | […] |
| `EADDRINUSE` hoặc Vite chuyển sang cổng 3001 | [Cổng và tiến trình đang lắng nghe] | […] | […] |
| [Sự cố khác] | […] | […] | […] |

## 5. Kết luận và chuẩn bị bảo vệ

**Kết luận** — [Mốc đã đạt, kết quả kiểm chứng, hạn chế còn tồn tại và điều nhóm học được.]

**Kịch bản tự kiểm tra trước buổi bảo vệ**

- [ ] Xác nhận đúng commit, URL và cổng đang chạy. Kiểm tra cả ba dịch vụ, tránh chạy trùng.
- [ ] Mở trang chủ và chỉ ra một tin nhận từ API. Giải thích nơi backend lưu dữ liệu.
- [ ] Minh họa thao tác ghi thiếu JWT bị từ chối. Đăng nhập, tạo một tin thử, sửa, tải lại và xóa đúng tin thử.
- [ ] Giải thích đường đi của yêu cầu, khóa chung, thời hạn JWT, cách khởi động ba container và sự khác nhau giữa Windows với Linux.
- [ ] Mở PR đã duyệt và giải thích phần việc của từng thành viên.
- [ ] Nếu làm Mốc 5, kiểm tra lại tên miền từ bên ngoài VPS ngay trước khi trình diễn. Chuẩn bị giải thích phần nâng cao đã thực hiện.

Đề ưu tiên ứng dụng đang chạy trực tiếp tại buổi bảo vệ. Nhóm dùng ảnh để minh chứng quá trình và chuẩn bị sẵn môi trường để chạy lại.
