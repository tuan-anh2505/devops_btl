# VIMARU News Portal · Hướng dẫn thực hành DevOps

Bắt đầu tại `C:\Users\QA\Desktop\btldevop`. Mở PowerShell trong VS Code bằng **Terminal → New Terminal**. Ở cửa sổ đang dùng CMD, gõ `powershell` rồi Enter trước khi dùng các lệnh PowerShell bên dưới. Mỗi khối lệnh ghi rõ nơi chạy. Dừng ở bước đầu tiên báo lỗi để kiểm tra trước khi đi tiếp.

**Tài liệu đi cùng** · [Đề gốc 4 trang](../nhiem-vu-sinh-vien.pdf) · [VPS, HTTPS và nâng cao](VPS-VA-NANG-CAO.md) · [Mẫu báo cáo Word](MAU-BAO-CAO.docx) · [Mẫu Markdown](MAU-BAO-CAO.md) · [Thư mục mẫu](mau/)

## 1. Đọc đề và lên kế hoạch

**Sản phẩm cần bảo vệ là một hệ thống đang chạy.** Trang 1 giới thiệu ba dịch vụ có sẵn. Trang 2 liệt kê các mốc. Trang 3 nêu cách chấm, yêu cầu báo cáo và phần bảo vệ. Trang 3–4 giải thích JWT. Giữ nguyên tính năng nghiệp vụ. Mọi cấu hình và sửa lỗi tích hợp nên có commit riêng để nhóm giải thích được.

| Phần | Điểm theo đề | Điều cần chứng minh |
|---|---:|---|
| Mốc 0 | 1 | Node chạy backend, frontend chạy và build được, hiển thị đúng dữ liệu API |
| Mốc 1 | 1 | Repo chung, ignore, commit theo việc, đưa mã qua PR có người review và duyệt trước khi merge |
| Mốc 2 | 1 | Ba Dockerfile, từng image chạy riêng, một docker-compose.yml chạy thông cả ba |
| Mốc 3 | 1 | Chạy đủ ứng dụng bằng Docker trên Windows |
| Mốc 4 | 1 | Chạy đủ bằng Docker trên Linux VM hoặc WSL2 và so sánh với Windows |
| Báo cáo | 2 | Một tài liệu có thành viên, link, kiến trúc, bằng chứng từng mốc, khó khăn và cách xử lý |
| Bảo vệ | 3 | Demo trực tiếp và trả lời được các bước nhóm đã làm |
| Mốc 5 tùy chọn | +1 | VPS, tên miền thật, truy cập được từ ngoài và giữ hoạt động tới buổi bảo vệ |
| Nâng cao | Tối đa +2 | CI/CD, reverse proxy/HTTPS, giám sát/logging có minh chứng |

Điểm cuối **tối đa 10**. Đề cho phép đạt 10 khi không làm Mốc 5. Hoàn thành Mốc 0–4, báo cáo và luyện demo trước khi chi tiền cho VPS. PDF nhắc một tài liệu hướng dẫn triển khai có tiêu chí trừ điểm chi tiết. Trong thư mục này chỉ có đề 4 trang, nên các lựa chọn như cổng 8080, SSH, CI, Ubuntu và Caddy dưới đây là đề xuất kỹ thuật của hướng dẫn.

**Cách chia việc gợi ý** · Một người chuẩn bị Git và mẫu báo cáo, một người phụ trách backend và auth, một người phụ trách frontend và proxy. Đổi người review giữa các PR. Cả nhóm cùng chạy thử trên Windows và Linux rồi tập giải thích từng phần. Sau mỗi mốc, chèn ảnh vào báo cáo ngay, ghi hệ điều hành, lệnh, commit nếu có, kết quả thực tế và một câu kết luận.

## 2. Hiểu đường đi của một yêu cầu

| Thành phần | Khi chạy Node trực tiếp | Trách nhiệm và nơi xem mã |
|---|---|---|
| Trình duyệt và frontend | `http://localhost:3000` | Vite phục vụ React. [App.jsx](../frontend/src/App.jsx) khai báo các trang. [api.js](../frontend/src/services/api.js) gọi HTTP. |
| Backend | `http://localhost:4000/api` | [Routes](../backend/src/routes/news.routes.js) quyết định thao tác nào cần JWT. [jsonDatabase.js](../backend/src/services/jsonDatabase.js) dùng `DATA_DIR` hoặc `backend/data`. |
| Auth-service | `http://localhost:5000/api` | [Controller](../auth-service/src/controllers/auth.controller.js) nhận mật khẩu, trả JWT và thời hạn. |

```text
Chạy Node     Trình duyệt nhận React từ :3000
                 ├── GET /api/pages, /api/news ──► :4000 ──► JSON
                 ├── POST /api/auth/login ───────► :5000 ──► JWT
                 └── POST, PUT, DELETE + JWT ────► :4000 ──► news.json

Chạy Docker   Trình duyệt ──► 127.0.0.1:8080 ──► frontend:80 (Nginx)
                 ├── / và /admin ────────────────► index.html + JS/CSS
                 ├── /api/auth/login ────────────► auth-service:5000/api/auth/login
                 ├── /api/auth/health ───────────► auth-service:5000/api/health
                 └── /api/news, /api/pages… ─────► backend:4000 ──► volume news_data
```

Ba khái niệm cần phân biệt khi debug

- **HTTP**. React chạy trong trình duyệt. Mở DevTools bằng F12 → Network → Fetch/XHR để xem URL, phương thức, trạng thái và dữ liệu trả về. Trang trắng hoặc thiếu dữ liệu có thể xuất hiện dù tiến trình vẫn sống.
- **Tên máy**. `localhost` luôn chỉ nơi đang thực hiện kết nối. Trong container frontend, nó chỉ container frontend. Trên điện thoại, nó chỉ điện thoại. Tên `backend` và `auth-service` được Docker phân giải trong mạng Compose. Nginx gọi các tên này thay cho trình duyệt. [Mạng Compose](https://docs.docker.com/compose/how-tos/networking/).
- **Cổng và nguồn truy cập**. `127.0.0.1:8080:80` công bố cổng 80 của container thành 8080 trên chính máy chạy Docker. Ba cổng Node trực tiếp tạo các origin khác nhau, nên hai API đang dùng `cors()`. Bản Docker dùng các đường dẫn tương đối trên cùng origin. CORS không cấp quyền quản trị. [Ánh xạ cổng](https://docs.docker.com/engine/network/port-publishing/).

### JWT qua một lần thêm tin

1. Người dùng mở `/admin`. Trình duyệt gửi mật khẩu bằng `POST /api/auth/login`. Sai mật khẩu trả 401. Đúng thì auth-service dùng `JWT_SECRET` ký JWT chứa `role: "admin"` và thời hạn `JWT_EXPIRES_IN`, ví dụ `2h`.
2. [Admin.jsx](../frontend/src/pages/Admin.jsx) lưu token tại `sessionStorage` với khóa `vimaru-admin-jwt`. Giao diện gửi `Authorization: Bearer <JWT>` cùng yêu cầu thêm, sửa hoặc xóa tin. Đọc tin công khai không cần token.
3. [Middleware](../backend/src/middleware/auth.js) dùng `jwt.verify` với cùng `JWT_SECRET`. Nó kiểm tra chữ ký và hạn dùng ngay tại backend. Code hiện tại không có bước kiểm tra role riêng. Lệch khóa, token thiếu hoặc hết hạn đều dẫn tới 401 khi ghi.
4. Đăng xuất xóa bản lưu trong tab. Bản token đã bị sao chép vẫn có thể có hiệu lực đến khi hết hạn hoặc đổi khóa. Đổi mật khẩu quản trị không tự hủy các token cũ. Sau khi xoay khóa ở cả hai API, tạo lại container và đăng nhập lại.

**Ba giá trị khác nhau** · `ADMIN_PASSWORD` là mật khẩu nhập ở trang quản trị. `JWT_SECRET` là bí mật chỉ hai dịch vụ máy chủ cần biết. JWT là chuỗi ngắn hạn gửi kèm yêu cầu. JWT ký trong app này có ba phần header, payload và chữ ký. Payload có thể đọc được. Tránh đưa dữ liệu bí mật vào đó, tránh dán token thật lên trang giải mã, dùng HTTPS khi truy cập từ Internet. Bộ mẫu dùng 32 byte ngẫu nhiên cho khóa. Xem [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken), [JWT và exp](https://www.rfc-editor.org/rfc/rfc7519.html#section-4.1.4) và [quy định khóa HS256](https://www.rfc-editor.org/rfc/rfc7518.html#section-3.2).

## 3. Mốc 0 · Chạy trực tiếp trên Windows

### 3.1. Kiểm tra máy và thư mục

```powershell
Set-Location 'C:\Users\QA\Desktop\btldevop'
Get-Location
Get-ChildItem -Directory
node --version
npm.cmd --version
git --version
Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue |
  Where-Object { $_.LocalPort -in 3000,3001,4000,5000,8080 } |
  Select-Object LocalAddress,LocalPort,OwningProcess
```

Lúc kiểm tra, máy đã có Node 22, npm 10, Git, Docker CLI, Compose và thư viện của cả ba dịch vụ. Repo gốc chưa khởi tạo Git, Docker Engine đang dừng, WSL2 chỉ liệt kê `docker-desktop`. Hãy kiểm tra lại vì trạng thái có thể thay đổi.

Nếu máy mới clone hoặc thiếu thư viện, khi các server đang dừng hãy cài theo lockfile. `npm ci` sẽ tạo lại `node_modules`. Không cần chạy mỗi lần mở dự án.

```powershell
npm.cmd --prefix frontend ci
npm.cmd --prefix backend ci
npm.cmd --prefix auth-service ci
```

**Quy tắc thư mục** · Tại `btldevop` dùng `npm.cmd --prefix frontend run dev`. Nếu terminal đang ở `btldevop\frontend` chỉ dùng `npm.cmd run dev`. Thêm prefix lần nữa sẽ tạo đường dẫn `frontend\frontend\package.json`, đúng lỗi ENOENT bạn đã gặp. Không gõ phần dấu nhắc `C:\...>`.

### 3.2. Tạo cấu hình riêng và tránh đưa bí mật vào Git

Chạy từ gốc. Mẫu bên dưới chỉ sao chép `.gitignore` khi chưa có. Nếu có tệp riêng, đối chiếu [mẫu](mau/.gitignore) rồi bổ sung các dòng còn thiếu. Để sẵn hai script trong `scripts` để sau này đưa lên repo cùng nhóm.

```powershell
if (!(Test-Path .gitignore)) { Copy-Item .\huong-dan\mau\.gitignore .\.gitignore }
New-Item -ItemType Directory -Path scripts -Force | Out-Null
foreach ($ten in 'tao-env.mjs','kiem-tra.mjs') {
  if (!(Test-Path ".\scripts\$ten")) { Copy-Item ".\huong-dan\mau\$ten" ".\scripts\$ten" }
}
node scripts/tao-env.mjs --node
```

[Script tạo biến](mau/tao-env.mjs) dùng Node 22. Nó dừng nếu một tệp đích đã tồn tại để tránh ghi đè. Khi đó hãy so sánh bằng trình soạn thảo với ba tệp `.env.example` có sẵn. Lưu UTF-8, đúng tên `.env`. Khởi động lại tiến trình sau khi thay đổi.

| Tệp | Cấu hình cần có |
|---|---|
| `frontend/.env` | `VITE_API_BASE_URL=http://localhost:4000/api` và `VITE_AUTH_BASE_URL=http://localhost:5000/api` |
| `backend/.env` | `PORT=4000` cùng `JWT_SECRET` dùng chung |
| `auth-service/.env` | `PORT=5000`, cùng `JWT_SECRET`, `ADMIN_PASSWORD` riêng và `JWT_EXPIRES_IN=2h` |

Để đăng nhập bản Node, mở riêng `auth-service/.env` và lấy giá trị `ADMIN_PASSWORD`. Khi dùng Docker, lấy mật khẩu ở `.env` gốc tạo tại Mốc 2. Không chụp các giá trị này. Mẫu trong mã nguồn có giá trị mặc định công khai, tránh sử dụng chúng trên Internet.

### 3.3. Chạy ứng dụng và kiểm tra

Mở ba terminal ở **cùng thư mục gốc**. Trong terminal A, chạy khối sau trước để thử ghi trên bản sao dữ liệu. Biến `DATA_DIR` chỉ có hiệu lực trong cửa sổ này. Mở lại terminal A thì chạy lại khối này nếu cần bản thử mới. Thư mục `backups/` đã được loại trong mẫu .gitignore.

```powershell
$thuMucThu = Join-Path (Get-Location).Path ("backups\node-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $thuMucThu -Force | Out-Null
Copy-Item .\backend\data\*.json -Destination $thuMucThu
$env:DATA_DIR = $thuMucThu
```

Sau đó chạy một dòng tương ứng trong mỗi cửa sổ. Giữ chúng mở đến hết bước 3.4.

| Terminal | Lệnh PowerShell | Địa chỉ dự kiến |
|---|---|---|
| A | `npm.cmd --prefix backend run dev` | [Health backend](http://localhost:4000/api/health) |
| B | `npm.cmd --prefix auth-service run dev` | [Health auth](http://localhost:5000/api/health) |
| C | `npm.cmd --prefix frontend run dev` | [Website](http://localhost:3000/) |

Ở terminal D tại gốc, build frontend và kiểm tra các API. Mốc 0 trong PDF chỉ liệt kê backend, frontend và dữ liệu. Chạy thêm auth ngay ở đây giúp tìm lỗi quản trị sớm.

```powershell
npm.cmd --prefix frontend run build
curl.exe -fsS http://localhost:4000/api/health
curl.exe -fsS http://localhost:5000/api/health
node scripts/kiem-tra.mjs --node
```

Kết quả mong đợi là Vite tạo `frontend/dist`, hai endpoint trả `status: "ok"` với hai tên khác nhau. Mở trang chủ, trang giới thiệu, danh sách và chi tiết tin. Đối chiếu một tiêu đề thực tế với `GET /api/news` trong Network. Chụp terminal build, URL trình duyệt và kết quả API.

### 3.4. Lỗi tích hợp cần kiểm chứng trước khi demo quản trị

Trong [frontend/src/services/api.js](../frontend/src/services/api.js), `...options` đang đứng sau `headers`. Với POST/PUT có token, đối tượng `options.headers` thay toàn bộ phần headers đã ghép. Dữ liệu thành `text/plain` thay vì JSON. Hệ quả đã tái hiện được là POST trả 400 và PUT có thể trả 200 nhưng nội dung vẫn cũ.

**Thử trước** · Đăng nhập ở [trang quản trị](http://localhost:3000/admin), tạo một tin riêng có tiêu đề và nội dung. Trong Network xem `Content-Type` của request. Nếu gặp lỗi như trên, thay riêng khối gọi `fetch` trong hàm `request` bằng đoạn này. Đưa thay đổi vào PR sửa lỗi tích hợp ở bước 4.3. Nếu muốn giữ nguyên bản phát ban đầu trên GitHub, thực hiện việc sửa sau khi PR đầu tiên đã merge.

```javascript
const res = await fetch(`${baseUrl}${path}`, {
  ...options,
  headers: { "Content-Type": "application/json", ...options.headers },
});
```

Thử lại. POST phải trả 201. Sửa tiêu đề, tải lại và kiểm tra giá trị mới, rồi xóa đúng bài vừa tạo. Nếu không xảy ra lỗi, kiểm tra phiên bản code trước khi áp dụng thay đổi. Không thêm tính năng mới vào đề.

[Script kiểm tra](mau/kiem-tra.mjs) mặc định kiểm tra health, pages, news và một POST không token với dữ liệu rỗng, mong đợi 401. Lệnh sau **có ghi dữ liệu**. Chỉ chạy ở môi trường thử, không chạy song song với người đang sửa tin.

```powershell
node --env-file=auth-service/.env scripts/kiem-tra.mjs --node --crud
```

Script đăng nhập, tạo tin thử có dấu nhận biết riêng, sửa, đọc lại, xóa và xác nhận 404. Nếu bị ngắt giữa chừng, kiểm tra tin thử còn sót. Script tự đặt header đúng nên vẫn cần kiểm tra trực tiếp bằng trình duyệt. Khi đã xong bước 3.4, dùng Ctrl+C tại chính terminal của từng dịch vụ. Kiểm tra thư mục dữ liệu thử nếu có sự cố. Chỉ đưa dữ liệu mẫu gốc vào Git.


## 4. Mốc 1 · Git và GitHub có review thật

Git lưu lịch sử cục bộ. GitHub giữ repo chung, PR, nhận xét, phê duyệt và lịch sử merge. `git add` chọn thay đổi cho commit kế tiếp, `commit` lưu một phiên bản, `push` đưa nhánh lên GitHub. PR là yêu cầu đưa thay đổi của nhánh vào nhánh đích.

### 4.1. Tạo nhánh chính sạch

Một bạn tạo repo chung trên GitHub, mời thành viên trong **Settings → Collaborators**. Với cách bên dưới chọn repo **rỗng**, bỏ chọn khởi tạo README, license và .gitignore trên web. Chọn quyền hiển thị phù hợp với quyền chia sẻ mã của môn học. Thay `TEN_NHOM` và `TEN_REPO` bằng tên thật. Đăng nhập Git theo lời nhắc trình duyệt, hoặc dùng SSH đã cấu hình. [Các cách xác thực GitHub](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/about-authentication-to-github).

Nếu repo đã có `main` và README trên GitHub, hãy clone sang thư mục mới, chép ba thư mục mã nguồn, `scripts` và thư mục tài liệu `huong-dan` vào đó, bỏ qua các tệp bí mật và thư mục cài đặt. Gộp quy tắc `.gitignore` với bản của repo. Từ thư mục clone, đặt tên và email bằng hai lệnh git config bên dưới, chạy git check-ignore rồi chuyển đến 4.2. Bỏ qua git init và các lệnh tạo main, remote, push ban đầu. Không ép ghi đè lịch sử bằng force push.

```powershell
git init -b main
git config user.name "Ho ten cua ban"
git config user.email "EMAIL_GITHUB_CUA_BAN"
git check-ignore -v .env backend/.env auth-service/.env frontend/.env frontend/node_modules/
git add .gitignore
git commit -m "chore: khoi tao quy tac bo qua tep cuc bo"
git remote add origin https://github.com/TEN_NHOM/TEN_REPO.git
git push -u origin main
```

Commit đầu chỉ chứa quy tắc ignore, để toàn bộ mã nguồn đi qua PR theo yêu cầu. Kiểm tra địa chỉ bằng `git remote -v`. Mỗi thành viên dùng tài khoản của mình. `package-lock.json`, dữ liệu mẫu `backend/data/*.json` và `.env.example` cần được lưu. Giữ `node_modules`, `dist`, mật khẩu, khóa riêng và bản sao dữ liệu thật ở ngoài Git. Tài liệu trong `huong-dan` chỉ là tài liệu làm việc cục bộ trừ khi nhóm quyết định chia sẻ.

### 4.2. Đưa mã lên qua Pull Request

```powershell
git switch -c feature/import-services
git add .gitignore
git add backend
git diff --cached --stat
git commit -m "feat: them API tin tuc va du lieu mau"
git add auth-service
git commit -m "feat: them dich vu cap JWT"
git add frontend
git commit -m "feat: them giao dien React"
git add scripts/tao-env.mjs scripts/kiem-tra.mjs
git commit -m "test: them cau hinh cuc bo va kiem tra API"
git status --short
git ls-files | Select-String '(^|/)(\.env($|\.(?!example$))|node_modules/|dist/)|\.(pem|key|pfx)$'
git log --oneline main..HEAD
```

Lệnh lọc tệp nhạy cảm không nên in tên nào. Kiểm tra thêm nội dung diff ở máy riêng trước khi push. Nếu bí mật đã vào commit, dừng push và xử lý lịch sử. Nếu từng bị công khai, thay ngay giá trị bị lộ. `.gitignore` không có tác dụng hồi tố với tệp đã track.

```powershell
git push -u origin feature/import-services
```

1. Vào **Pull requests → New pull request**, đặt base `main`, compare `feature/import-services`. Mô tả phạm vi, cách chạy, kết quả build và kiểm tra API. Đính kèm ảnh đã che thông tin nhạy cảm.
2. Người khác trong nhóm xem **Files changed**, kiểm tra bí mật và lockfile, chạy thử, góp ý cụ thể. Tác giả sửa và push trên cùng nhánh nếu cần. Người review xác nhận bản mới rồi **Review changes → Approve → Submit review**. GitHub không cho tác giả tự duyệt PR của mình. [Quy trình duyệt PR](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/approving-a-pull-request-with-required-reviews).
3. Sau khi có approval, merge vào `main`. Muốn giữ từng commit trên nhánh chính, chọn **Create a merge commit** nếu được phép. Chụp danh sách commits, review, thời điểm phê duyệt và merge. Nếu làm cá nhân, trao đổi với giảng viên để có người review hợp lệ.

### 4.3. Lặp lại quy trình cho từng việc

```powershell
git switch main
git pull --ff-only origin main
```

Nếu chưa sửa ở bước 3.4, chạy `git switch -c fix/json-headers` rồi sửa, khởi động lại ba terminal theo 3.3, thử lại theo 3.4 và dùng các lệnh sau. Nếu đã sửa trong PR đầu thì bỏ qua nhánh này. Sau mỗi PR đã merge, quay về `main` và kéo thay đổi mới trước khi tạo nhánh tiếp.

```powershell
git add frontend/src/services/api.js
git diff --cached
git commit -m "fix: giu header JSON khi gui JWT"
git push -u origin fix/json-headers
```

Các PR sau có thể tách theo đóng gói, kiểm thử tự động, triển khai VPS và tài liệu vận hành. Viết `README.md` của repo ghi rõ các lệnh cần chạy, ví dụ dùng `node scripts/tao-env.mjs` cho Docker và `node scripts/tao-env.mjs --node` cho Node. Người clone repo chỉ cần dùng bản đã merge của bộ script và cấu hình.

## 5. Mốc 2 · Đóng gói ba dịch vụ

### 5.1. Các khái niệm cần giải thích được

| Thuật ngữ | Áp dụng trong bài |
|---|---|
| Dockerfile, image, container | Dockerfile là công thức. `docker build` tạo image. `docker run` khởi chạy một container từ image đó. |
| Build context | Đối số cuối như `./backend` giới hạn nguồn mà Dockerfile có thể COPY. `.dockerignore` loại thư viện Windows, tệp cấu hình riêng và log khỏi context. |
| Multi-stage build | Frontend dùng Node để build, sau đó Nginx chỉ phục vụ `dist`. Máy người xem không cần Node. |
| EXPOSE và publish | `EXPOSE 4000` mô tả cổng ứng dụng. `-p` hoặc `ports` mới công bố cổng ra host. Giao tiếp trong Compose dùng cổng nội bộ. |
| Mạng Compose | Ba container cùng mạng mặc định, gọi nhau bằng tên service. IP có thể đổi sau khi tạo lại container. |
| Volume | Nơi lưu độc lập với vòng đời container. `news_data` gắn vào `/app/data` để backend đọc và ghi JSON. |
| Healthcheck | Kiểm tra lặp xem tiến trình có phản hồi. `depends_on` kèm `service_healthy` giúp chờ API trước khi tạo frontend. Kiểm tra health chưa chứng minh đọc được file JSON hay ghi thành công. |

### 5.2. Chuẩn bị Docker và áp dụng mẫu

Mở **Docker Desktop** trên Windows, dùng Linux containers và đợi Engine sẵn sàng. Chạy `docker version` phải có **Client** và **Server**. Nếu chỉ có Client và báo lỗi pipe, xem mục 8. Dùng Compose dạng `docker compose` có dấu cách.

```powershell
docker version
docker compose version
docker info --format '{{.OSType}}'
git switch main
git pull --ff-only origin main
git switch -c devops/docker
```

Kiểm tra `git status --short`. Hãy lưu các chỉnh sửa cục bộ của mình trước. **Các lệnh sao chép sẽ thay thế** hai tệp frontend và `auth-service/.dockerignore` đã có. Đọc và đối chiếu với bản nhóm đã commit. Những tệp khác được tạo mới trong dự án ban đầu.

```powershell
Copy-Item .\huong-dan\mau\backend\Dockerfile .\backend\Dockerfile
Copy-Item .\huong-dan\mau\auth-service\Dockerfile .\auth-service\Dockerfile
Copy-Item .\huong-dan\mau\frontend\Dockerfile .\frontend\Dockerfile
Copy-Item .\huong-dan\mau\frontend\nginx.conf .\frontend\nginx.conf
foreach ($dir in 'frontend','backend','auth-service') {
  Copy-Item .\huong-dan\mau\.dockerignore "$dir\.dockerignore"
}
Copy-Item .\huong-dan\mau\docker-compose.yml .\docker-compose.yml
Copy-Item .\huong-dan\mau\.env.example .\.env.example
node scripts/tao-env.mjs
git check-ignore -v .env
docker compose config --quiet
docker compose config --services
```

Lần này `node scripts/tao-env.mjs` tạo `.env` ở gốc cho Compose. Hai API cùng lấy JWT_SECRET từ đây. Mật khẩu quản trị chỉ chuyển vào auth-service. Nếu đã có `.env` thì điền các biến còn thiếu theo [mẫu](mau/.env.example). Biến đã đặt trong shell có thể ghi đè tệp. Tránh chụp `docker compose config` nguyên văn vì giá trị có thể được thay vào đầu ra. [Nội suy biến](https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/).

### 5.3. Đọc từng tệp trước khi build

- [Backend](mau/backend/Dockerfile) và [auth-service](mau/auth-service/Dockerfile) dùng Node 22 Alpine, cài `npm ci --omit=dev` và chạy `node src/app.js` dưới user `node`. Backend chép thêm dữ liệu mẫu và cấp quyền ghi cho user này. Mẫu dùng Node 22 theo môi trường hiện có. [Lịch phát hành Node](https://nodejs.org/en/about/previous-releases).
- [Frontend](mau/frontend/Dockerfile) cài cả devDependencies để có Vite. `ARG` trong stage build cấp hai giá trị `/api`. Vite ghi chúng vào JS tại lúc build. Đổi giá trị thì build lại frontend. Không truyền bí mật vào `VITE_*`. [Cách Vite xử lý biến](https://vite.dev/guide/env-and-mode).
- [Nginx](mau/frontend/nginx.conf) chuyển `/api/auth/` đến auth-service, `/api/` còn lại đến backend. `$request_uri` giữ cả đường dẫn và chuỗi truy vấn. Riêng `/api/auth/health` được đổi thành `/api/health`. `try_files` giúp tải lại trang `/admin` không bị 404. DNS `127.0.0.11` của mạng Docker giúp tra tên lúc cần. [DNS trong Docker](https://docs.docker.com/engine/network/) và [proxy_pass](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_pass).
- **Vì sao phải đổi cấu hình gốc** · `api.js` tự nối `/auth/login`. Đặt biến auth bằng `/auth` sẽ thành `/auth/auth/login`. Dùng `/api` sẽ tạo đúng `/api/auth/login`. Nginx gốc chỉ phục vụ SPA, nên GET API có thể trả HTML kèm mã 200. Luôn nhìn cả `Content-Type` và dữ liệu.
- [Compose](mau/docker-compose.yml) chỉ mở `127.0.0.1:8080`. Backend và auth-service không cần công bố 4000, 5000 ra ngoài. Mẫu bật kiểm tra sức khỏe, ghi log có giới hạn, tự chạy lại khi có sự cố tiến trình và sử dụng một volume. [Thứ tự khởi động](https://docs.docker.com/compose/how-tos/startup-order/).

### 5.4. Build và chạy thử từng image riêng

Từ gốc, dùng PowerShell. Ba cổng thử được chọn để tránh xung đột với các cổng Node. Hai API thử dùng cấu hình **cục bộ** đã tạo ở Mốc 0. Hai tệp đó có khóa chung. Trên máy clone mới cần chạy `node scripts/tao-env.mjs --node` trước nếu chưa có.

```powershell
docker build -t vimaru-backend:lab ./backend
docker build -t vimaru-auth:lab ./auth-service
docker build -t vimaru-frontend:lab ./frontend
docker run -d --rm --name vimaru-test-api --env-file backend/.env -p 127.0.0.1:14000:4000 vimaru-backend:lab
docker run -d --rm --name vimaru-test-auth --env-file auth-service/.env -p 127.0.0.1:15000:5000 vimaru-auth:lab
docker run -d --rm --name vimaru-test-web -p 127.0.0.1:18080:80 vimaru-frontend:lab
docker ps --filter "name=vimaru-test"
```

Sau khi container đã khởi động, chạy các kiểm tra bên dưới rồi lưu ảnh. Ở bước độc lập, frontend chỉ cần phục vụ được HTML và JS. Tên mạng của hai API sẽ hoạt động khi chuyển sang Compose.

```powershell
curl.exe -fsS http://127.0.0.1:14000/api/health
curl.exe -fsS http://127.0.0.1:14000/api/pages
curl.exe -fsS http://127.0.0.1:15000/api/health
curl.exe -fsSI http://127.0.0.1:18080/
docker exec vimaru-test-web nginx -t
docker stop vimaru-test-api vimaru-test-auth vimaru-test-web
```

### 5.5. Kết nối cả ba và thử lưu dữ liệu

```powershell
docker compose up -d --build --wait --wait-timeout 120
docker compose ps
docker compose logs --tail=30
curl.exe -fsS http://127.0.0.1:8080/api/health
curl.exe -fsS http://127.0.0.1:8080/api/auth/health
node scripts/kiem-tra.mjs
node --env-file=.env scripts/kiem-tra.mjs --crud
```

`--build` tạo hoặc cập nhật image, `-d` chạy nền, `--wait` chờ trạng thái running hoặc healthy. [Tài liệu compose up](https://docs.docker.com/reference/cli/docker/compose/up/). Mở [trang chủ Docker](http://127.0.0.1:8080/) và [quản trị Docker](http://127.0.0.1:8080/admin) bằng **cùng tên máy** để giữ sessionStorage. Dùng mật khẩu `.env` gốc.

1. Đọc một bài tin, mở phần giới thiệu và tải lại trực tiếp `/admin`. Thử sai mật khẩu một lần rồi đăng nhập đúng.
2. Tạo bài có tên riêng, chẳng hạn `Nhom03-ThuVolume`. Ghi ID. Chỉnh nội dung và tải lại. Chụp mã HTTP và nội dung đã thay đổi.
3. Chạy khối sau ở máy thử nghiệm. Các lệnh tạo lại container nhưng giữ volume. Chờ cả ba healthy, tải lại trang và tìm đúng bài. Cuối cùng xóa bài đó bằng giao diện.

```powershell
docker compose down
docker compose up -d --wait --wait-timeout 120
docker compose ps
docker compose exec -T backend ls -l /app/data
```

**Dữ liệu** · Khi volume mới trống, Docker sao chép dữ liệu mẫu từ image vào volume. Lần sau volume đã có dữ liệu sẽ che nội dung cùng đường dẫn trong image. Việc sửa JSON bên Windows và build lại có thể không thay dữ liệu đang chạy. `docker compose down` giữ named volume theo mặc định. **Tránh `down -v` khi cần giữ dữ liệu**. Mẫu ghi nguyên tệp JSON và không có khóa giao dịch, nên dùng một backend và tránh nhiều người ghi cùng lúc. [Volume](https://docs.docker.com/engine/storage/volumes/) và [compose down](https://docs.docker.com/reference/cli/docker/compose/down/).

### 5.6. Đưa cấu hình qua PR

```powershell
git add backend/Dockerfile backend/.dockerignore auth-service/Dockerfile auth-service/.dockerignore
git commit -m "build: dong goi hai API"
git add frontend/Dockerfile frontend/nginx.conf frontend/.dockerignore
git commit -m "build: phuc vu React va dinh tuyen API qua Nginx"
git add docker-compose.yml .env.example
git diff --cached
git commit -m "build: ket noi ba dich vu va luu du lieu voi Compose"
git push -u origin devops/docker
```

Nhờ một bạn khác clone, tạo `.env` mới, thử lại và duyệt trước khi merge. Lưu link PR cùng ảnh build riêng, health, Compose, Network và thử volume. Đợi merge rồi cập nhật `main` để so sánh cùng phiên bản trên hai hệ điều hành.


## 6. Mốc 3 · Minh chứng Docker trên Windows

Ở Mốc 2 bạn đã kiểm tra cách đóng gói. Mốc 3 cần cho thấy **môi trường Windows thực sự chạy đủ ứng dụng**. Từ PowerShell trong thư mục gốc, sau khi PR đã merge và working tree không còn thay đổi mã cần lưu, chạy các lệnh sau.

```powershell
git switch main
git pull --ff-only origin main
git rev-parse --short HEAD
Get-CimInstance Win32_OperatingSystem | Select-Object Caption,Version
docker context show
docker version
docker compose version
docker compose up -d --build --wait --wait-timeout 120
docker compose ps
node scripts/kiem-tra.mjs
```

Mở `http://127.0.0.1:8080` trong trình duyệt Windows. Thử xem tin, đăng nhập, thêm, sửa, tải lại và xóa tin thử. Chụp ảnh có URL, terminal Windows, ba dịch vụ healthy, commit và kết quả. Dùng `docker compose logs --tail=50 frontend backend auth-service` khi cần đối chiếu. Cách chụp ảnh gọn là dùng Win+Shift+S và cắt vùng có token.

**Trước khi sang WSL2** · Từ chính thư mục này chạy lệnh dưới để giải phóng cổng 8080. Giữ nguyên volume. Để chuyển lại sau này, làm ngược lại bằng cách dừng bản Linux trước, rồi chạy `docker compose up -d --wait` tại bản Windows.

```powershell
docker compose down
```

## 7. Mốc 4 · Linux với Ubuntu WSL2

### 7.1. Tạo môi trường Linux để học và chạy lại

WSL2 cho phép chạy bản phân phối Linux trên Windows. `docker-desktop` là môi trường Docker Desktop quản lý nội bộ. Tại thời điểm kiểm tra, máy này chưa có Ubuntu để làm việc. Đề cho phép **WSL2 hoặc máy ảo Linux**. Các bước dưới dùng WSL2 để tận dụng Docker Desktop.

Trong PowerShell, kiểm tra bản đã cài và tên bản có thể cài. Nếu đã có Ubuntu phiên bản 2 thì dùng luôn. Nếu chưa có, chạy lệnh cài trong PowerShell có quyền quản trị khi Windows yêu cầu. Có thể cần khởi động lại. Tạo tên đăng nhập và mật khẩu Linux khi được hỏi. Mật khẩu không hiện ký tự khi gõ là bình thường.

```powershell
wsl.exe --list --verbose
wsl.exe --list --online
wsl.exe --install -d Ubuntu
```

Sau khi cài, dùng `wsl.exe --list --verbose`. Nếu cột VERSION là 1, chạy `wsl.exe --set-version Ubuntu 2`. Thay tên Ubuntu nếu danh sách hiển thị tên khác. Trong Docker Desktop chọn **Settings → General → Use the WSL 2 based engine**, rồi **Resources → WSL Integration → Ubuntu → Apply & Restart**. Mở Ubuntu từ Start hoặc chạy `wsl.exe -d Ubuntu`. [Cài WSL](https://learn.microsoft.com/en-us/windows/wsl/install) và [tích hợp Docker Desktop](https://docs.docker.com/desktop/features/wsl/).

Khi dùng phương án này, dùng CLI được tích hợp trong Ubuntu. Tránh cài thêm daemon Docker riêng trong cùng distro để không nhầm hai engine. Nếu muốn hai máy độc lập hoàn toàn, dùng Ubuntu VM với [Docker Engine cho Ubuntu](https://docs.docker.com/engine/install/ubuntu/), chạy các bước tương tự bằng `sudo docker` khi cần. Với VM nên kiểm tra trong trình duyệt VM hoặc dùng SSH tunnel vì bản mẫu chỉ lắng nghe trên loopback.

### 7.2. Chạy trong Ubuntu

Các lệnh **Bash** dưới đây chạy sau khi đã vào Ubuntu. `~` là thư mục cá nhân, `pwd` cho biết đang đứng ở đâu, `ls -la` hiện cả tệp ẩn, `sudo` chạy một lệnh với quyền quản trị. Đặt repo trong `~/btldevop-linux` để dùng hệ thống tệp Linux. Nếu thiếu Git, curl, openssl, dùng `sudo apt update` rồi `sudo apt install -y git curl openssl`.

```bash
cat /etc/os-release
uname -r
whoami
docker version
docker compose version
git clone https://github.com/TEN_NHOM/TEN_REPO.git ~/btldevop-linux
cd ~/btldevop-linux
pwd
git rev-parse --short HEAD
ls -la
```

Repo riêng tư cần quyền truy cập GitHub từ Ubuntu. Nếu đã clone, vào thư mục cũ, `git switch main` và `git pull --ff-only` thay cho lệnh clone. Kiểm tra cùng commit với Windows. Không chép `node_modules` hay `.env` từ Windows qua. Dùng Bash sau để tạo bí mật riêng khi chưa có `.env`. Đoạn này không yêu cầu cài Node trên host.

```bash
if [ ! -e .env ]; then
  ( set -e
    umask 077
    jwt=$(openssl rand -hex 32)
    admin=$(openssl rand -hex 18)
    printf 'JWT_SECRET=%s\nADMIN_PASSWORD=%s\nJWT_EXPIRES_IN=2h\n' "$jwt" "$admin" > .env
  )
fi
chmod 600 .env
git check-ignore -v .env
docker compose config --quiet
docker compose up -d --build --wait --wait-timeout 120
docker compose ps
curl -fsS http://127.0.0.1:8080/api/health
curl -fsS http://127.0.0.1:8080/api/auth/health
curl -fsS 'http://127.0.0.1:8080/api/news?limit=1'
```

Đọc mật khẩu riêng bằng trình soạn thảo như `nano .env` ở cửa sổ không quay màn hình. Dùng trình duyệt Windows mở lại `http://127.0.0.1:8080` nếu Docker Desktop đã tích hợp. Đăng xuất rồi đăng nhập lại vì lần triển khai này có khóa khác. Thử cùng quy trình CRUD và lưu dữ liệu như Windows. Chụp `cat /etc/os-release`, lệnh chạy từ Bash, `docker compose ps`, truy vấn API và trình duyệt.

Dừng dự án Linux từ đúng thư mục bằng `docker compose down` nếu cần quay lại Windows. Khi hai bản dùng cùng Docker Engine, tên thư mục `btldevop` và `btldevop-linux` giúp phân biệt hai dự án và volume mặc định. **Chỉ mở Ubuntu và chụp `docker ps` của phiên Windows sẽ thiếu minh chứng đã triển khai từ Linux.**

### 7.3. So sánh trong báo cáo

| Nội dung | Windows | Ubuntu WSL2 |
|---|---|---|
| Terminal và đường dẫn | PowerShell, `C:\Users\QA\Desktop\btldevop` | Bash, `~/btldevop-linux` |
| Dụng cụ | `npm.cmd`, `curl.exe`, biến `$env:TEN` | `npm` nếu cài Node, `curl`, `export TEN=...` |
| Quyền và tên file | Thường không phân biệt hoa thường | Phân biệt hoa thường, kiểm tra quyền ghi bằng `ls -l` |
| Xuống dòng | Có thể là CRLF | Script shell nên dùng LF để tránh lỗi `^M` |
| Engine | Docker Desktop chạy Linux containers | Có thể cùng engine thông qua tích hợp WSL2, hãy ghi rõ |
| Kết quả | Điền commit, mã HTTP, quản trị, volume | Điền kết quả thực tế và giải thích khác biệt |

Không cần bịa khác biệt về tốc độ. Nếu cùng chức năng và trạng thái HTTP, ghi rõ kết quả giống nhau và chỉ ra cách thiết lập, đường dẫn, tên volume khác nhau.

## 8. Giải quyết lỗi theo triệu chứng

| Hiện tượng | Kiểm tra đầu tiên | Cách xử lý |
|---|---|---|
| `ENOENT frontend\frontend` | Đọc đường dẫn thật bằng `Get-Location` | Đã ở frontend thì bỏ `--prefix frontend`. |
| `EADDRINUSE` hoặc Vite nhảy 3001 | Xem cổng và PID ở bước 3.1. Dùng `Get-Process -Id 1234` với PID thực. | Nếu app cũ đúng thì dùng lại, hoặc Ctrl+C tại terminal sở hữu. Dừng cả tiến trình `--watch` đang chờ. Không tắt hàng loạt node.exe. |
| `dockerDesktopLinuxEngine` hoặc `docker_engine` không tìm thấy | Xem `docker version` và `docker context ls` | Mở Docker Desktop, đợi Server sẵn sàng và chọn đúng context Linux. |
| `docker` không có trong Ubuntu | Xem distro và WSL Integration | Bật tích hợp đúng distro và mở lại terminal. |
| `port is already allocated` | `docker ps` ở cả hai môi trường | Dừng bản Compose cũ bằng `down` từ đúng thư mục. Có thể đổi riêng cổng host, rồi cập nhật URL kiểm thử. |
| `502 Bad Gateway` | `docker compose ps`, `docker compose logs --tail=50 frontend backend auth-service` | Kiểm tra tên service, cổng nội bộ, health và mạng. Sau khi tạo lại API, chờ vài giây để DNS cập nhật. |
| API trả HTML, `Unexpected token <` hoặc `/auth/auth/login` | Network xem Request URL và Content-Type | Sửa cả hai biến build về `/api`, đặt đúng location Nginx, chạy `docker compose up -d --build`. |
| Login 401 hoặc ghi 401 | Phân biệt endpoint trả lỗi | Login sai thì kiểm tra mật khẩu của đúng môi trường. Ghi 401 thì kiểm tra Bearer, hạn dùng, khóa chung. Sau khi sửa .env dùng `docker compose up -d --force-recreate` rồi login lại. |
| POST 400, PUT 200 mà dữ liệu cũ | Kiểm tra dữ liệu và Content-Type trên trình duyệt | Điền tiêu đề và nội dung, kiểm tra thứ tự ghép headers ở bước 3.4 và build lại frontend. |
| Health 200 nhưng GET 500 hoặc ghi lỗi | Xem log backend, `docker compose exec backend ls -l /app/data` | Cần cả hai JSON và quyền ghi của user node. Xác minh volume trước khi sửa. Sao lưu trước khi thay đổi dữ liệu. |

## 9. Báo cáo và buổi bảo vệ

Mở [mẫu Word](MAU-BAO-CAO.docx) hoặc [mẫu Markdown](MAU-BAO-CAO.md). Nộp **một** bản đã hoàn chỉnh. Thêm link repo, thành viên, link online nếu thực hiện, kiến trúc, ảnh có chú thích cho từng mốc, so sánh hai hệ điều hành, khó khăn và cách kiểm tra lại. Có thể lấy hai sự cố thật đã gặp là ENOENT và EADDRINUSE. Đề ưu tiên kết quả chạy thực tế lúc bảo vệ.

**Kịch bản luyện tập gợi ý** · Mở PR đã review → chỉ commit triển khai → chạy `docker compose ps` → truy cập website và đối chiếu dữ liệu API → chạy kiểm tra thiếu JWT → đăng nhập → tạo và sửa tin → tải lại → chứng minh volume → xóa tin thử → trình bày ảnh đối chiếu Windows/Linux → nếu có, mở tên miền bằng 4G và cho xem CI/log.

| Câu hỏi dễ gặp | Ý chính để trả lời |
|---|---|
| Vì sao frontend Docker không gọi `localhost:4000`? | JS chạy trên máy người truy cập. Nginx nhận cùng origin rồi gọi backend qua mạng Compose. |
| Nếu auth-service ngừng sau khi đã đăng nhập thì sao? | Backend đang chạy vẫn kiểm tra token còn hạn bằng khóa chung. Việc cấp token mới bị gián đoạn. |
| Vì sao có thể đăng nhập thành công mà ghi tin vẫn 401? | Auth-service kiểm tra mật khẩu. Backend kiểm tra chữ ký và hạn token. Hai khóa có thể lệch hoặc request thiếu Bearer. |
| Vì sao dừng container mà không mất tin? | Dữ liệu ở named volume. Dùng đúng project và volume khi tạo lại. Cần bản sao lưu riêng nếu ổ đĩa hỏng. |
| CI có thay thế demo được không? | CI trong mẫu thử HTTP tự động. Người dùng vẫn cần chạy giao diện thật để kiểm tra JavaScript, DNS, đăng nhập và trình bày quy trình. |
| Hệ thống còn giới hạn nào? | Ghi đồng thời vào JSON có thể gây mất thay đổi. Một mật khẩu quản trị chung, thiếu giới hạn đăng nhập và thu hồi token tức thời. Đây là môi trường học tập. |

**Tự kiểm trước khi nộp**

- [ ] Mốc 0 có ảnh build và tin trên trình duyệt khớp API.
- [ ] Mốc 1 có commit theo việc, link PR và approval trước merge.
- [ ] Mốc 2 có ba lần thử độc lập và kiểm chứng luồng JWT, ghi/đọc qua Compose.
- [ ] Mốc 3 có bằng chứng Windows chạy đủ ba dịch vụ.
- [ ] Mốc 4 có lần chạy từ Linux và bảng so sánh thật.
- [ ] Báo cáo đã che bí mật, kiểm tra link, ghi đủ thành viên và kết quả.
- [ ] Nhóm đã tập trình diễn lại trực tiếp trên đúng máy, có sẵn image và dữ liệu demo.
- [ ] Nếu chọn Mốc 5 hoặc nâng cao, đã thử từ ngoài mạng, có ảnh thật và kế hoạch duy trì.

**Phần tiếp theo** · [Mốc 5, CI, HTTPS, theo dõi, sao lưu và phục hồi](VPS-VA-NANG-CAO.md).
