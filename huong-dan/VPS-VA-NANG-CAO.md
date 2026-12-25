# VPS, tên miền và các phần nâng cao

[Quay lại hướng dẫn Mốc 0–4](HUONG-DAN.md) · [Mẫu báo cáo](MAU-BAO-CAO.docx)

Trang 2–3 của đề cho **+1 điểm tùy chọn** khi triển khai VPS với tên miền thật và giữ hoạt động đến buổi bảo vệ. Các nội dung nâng cao được cộng tối đa **+2** cho cả nhóm tiêu chí. Tổng điểm có trần 10. Có thể làm CI và theo dõi trên máy cá nhân trước, rồi quyết định có thuê VPS hay không.

## 10. CI và chuyển giao phiên bản

### 10.1. CI cho từng Pull Request

**CI** là kiểm tra tích hợp tự động mỗi lần có PR hoặc cập nhật nhánh chính. Áp dụng sau khi cấu hình ở Mốc 2 đã merge. Trong PowerShell ở gốc dự án, đọc trước [workflow mẫu](mau/ci.yml).

```powershell
git switch main
git pull --ff-only origin main
git switch -c devops/ci
New-Item -ItemType Directory -Force .github/workflows | Out-Null
Copy-Item .\huong-dan\mau\ci.yml .\.github\workflows\ci.yml
git add .github/workflows/ci.yml
git commit -m "ci: kiem tra Compose va CRUD tren Ubuntu"
git push -u origin devops/ci
```

Tạo PR rồi mở **Actions → VIMARU CI**. Tác vụ lấy đúng mã, thiết lập Node 22, tạo bí mật dùng một lần, kiểm tra Compose, build và chờ ba service sẵn sàng. Sau đó nó thử HTML ở `/admin`, hai health, dữ liệu, kiểm tra thiếu JWT, rồi đăng nhập và CRUD trên dữ liệu tạm. Nếu thất bại, đọc bước đầu tiên báo lỗi. Cuối cùng dừng Compose trên runner. Không cần mật khẩu VPS hay khóa JWT sản xuất. Chụp tên workflow, commit, kết quả từng bước và liên kết lần chạy. [GitHub Actions](https://docs.github.com/en/actions/get-started/quickstart) và [quyền tối thiểu](https://docs.github.com/en/actions/reference/security/secure-use).

**Giới hạn** · Đây là CI với kiểm thử HTTP. Nó không chạy JavaScript trong trình duyệt và chưa tự triển khai lên VPS. Hãy thử cả giao diện quản trị và mô tả đúng những gì nhóm đã làm.

### 10.2. Phát hành bản đã qua kiểm thử, tùy chọn

**Continuous delivery** chuẩn bị bản có thể triển khai sau khi kiểm thử. **Continuous deployment** còn tự đưa bản đạt kiểm thử lên môi trường đích. Đừng ghi “đã tự động deploy” nếu nhóm vẫn đăng nhập VPS và chạy lệnh thủ công.

Để tạo một gói phát hành có thể truy vết, thêm hai bước sau vào `jobs.compose-test.steps` của workflow, ngay sau bước kiểm thử và trước phần xem log. Điều chỉnh thụt lề cho ngang với các bước khác. Lệnh `git archive` đóng gói đúng mã đã commit. Kiểm tra repo sạch bí mật trước khi bật tính năng này. Gói chỉ chứa mã đã theo dõi, VPS vẫn cần build image.

```yaml
      - name: Đóng gói bản đã kiểm thử trên main
        if: github.event_name == 'push' && github.ref == 'refs/heads/main'
        run: git archive --format=tar.gz -o "vimaru-$GITHUB_SHA.tar.gz" HEAD
      - name: Lưu gói theo mã commit
        if: github.event_name == 'push' && github.ref == 'refs/heads/main'
        uses: actions/upload-artifact@v4
        with:
          name: vimaru-${{ github.sha }}
          path: vimaru-*.tar.gz
          retention-days: 7
```

Sau khi merge, mở **Actions → lần chạy trên main → Artifacts**, tải gói, đối chiếu commit với `git rev-parse HEAD`. Mục 11 triển khai thủ công cùng commit từ Git. Nếu nhóm mở rộng sang CD tự động, tách job deploy chỉ cho main đã kiểm thử, dùng môi trường production, quyền tối thiểu và duyệt trước nếu gói GitHub hỗ trợ. Xác minh SSH host key, giữ khóa riêng ngoài repo, kiểm tra health sau cập nhật và có bước quay lại phiên bản trước. [Artifacts](https://docs.github.com/en/actions/tutorials/store-and-share-data) và [GitHub Environments](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments).

## 11. Mốc 5 · VPS và tên miền thật

### 11.1. Hệ thống sẽ chạy ở đâu

VPS là máy ảo của nhà cung cấp, có CPU, RAM, ổ đĩa, hệ điều hành và địa chỉ mạng riêng. Máy vẫn chạy khi laptop đã tắt. Tên miền được phân giải qua DNS thành IP công cộng của VPS. TLS bảo vệ kết nối HTTPS giữa trình duyệt và máy chủ. Ví dụ dùng một VPS Ubuntu Server 24.04 LTS sạch, có IPv4 công cộng và tài khoản có sudo. Thay `news.example.com`, `IP_VPS`, `ubuntu`, `TEN_NHOM` và `TEN_REPO` bằng thông tin thật. Tên example chỉ minh họa.

```text
Điện thoại ngoài mạng → https://news.example.com
                       → DNS trả IP của VPS
                       → TCP 443 trên VPS → Caddy kết thúc TLS
                       → frontend:80 (Nginx)
                           ├── trang React
                           ├── backend:4000      → volume news_data
                           └── auth-service:5000 → cấp JWT
```

Mẫu VPS thêm Caddy làm lớp hạ tầng phía trước ba service của đề. File Compose chính vẫn mở 8080 trên loopback để chẩn đoán tại VPS. Caddy đi qua mạng Docker đến `frontend:80`. Không mở 3000, 4000, 5000 hay 8080 cho Internet. [Caddy reverse proxy](https://caddyserver.com/docs/quick-starts/reverse-proxy) và [Docker port publishing](https://docs.docker.com/engine/network/port-publishing/).

### 11.2. Đưa cấu hình VPS qua PR trước

Từ Windows, xem [Compose bổ sung](mau/docker-compose.vps.yml) và [Caddyfile](mau/Caddyfile). DOMAIN được cấp trên VPS lúc chạy.

```powershell
git switch main
git pull --ff-only origin main
git switch -c devops/https
Copy-Item .\huong-dan\mau\docker-compose.vps.yml .\
Copy-Item .\huong-dan\mau\Caddyfile .\
git add docker-compose.vps.yml Caddyfile
git commit -m "deploy: them HTTPS cho VPS bang Caddy"
git push -u origin devops/https
```

Nhờ thành viên khác duyệt rồi merge. Chọn commit trên main đã qua CI. Ghi lại mã đầy đủ của commit đó trước khi cài đặt.

### 11.3. Chuẩn bị quyền truy cập và DNS

1. Chọn máy có đủ RAM, dung lượng và thời hạn tới sau buổi bảo vệ. Xem phí gia hạn VPS, IP, tên miền và bản sao lưu. Tạo máy từ ảnh Ubuntu của nhà cung cấp, ưu tiên đăng nhập SSH bằng khóa. Không cần dùng thông tin bí mật của GitHub để đăng nhập VPS.
2. Trong PowerShell kiểm tra `Get-ChildItem $HOME\.ssh`. Nếu chưa có cặp khóa phù hợp, tạo khóa dưới tên mới, đặt passphrase, lưu giữ khóa riêng. Chỉ dán nội dung file `.pub` vào trang cấu hình SSH key của nhà cung cấp. Nếu đã có tệp cùng tên, chọn tên khác, không ghi đè. [OpenSSH Ubuntu](https://ubuntu.com/server/docs/how-to/security/openssh-server/).
3. Tại firewall của nhà cung cấp, cho phép TCP 22 từ IP quản trị hoặc cổng SSH thực tế của bạn. Cho phép TCP 80 và 443 từ Internet. Đảm bảo firewall trên Ubuntu tương thích. Giữ phiên SSH hiện tại mở và thử được phiên thứ hai trước khi siết quy tắc. Docker có thể đặt quy tắc mạng riêng, nên cần kiểm soát cả `ports` trong Compose. [Docker và firewall Ubuntu](https://docs.docker.com/engine/install/ubuntu/#firewall-limitations).
4. Tại dịch vụ DNS đang quản lý tên miền, tạo bản ghi **A**, tên `news`, giá trị là IPv4 công cộng của VPS. Dùng `@` nếu triển khai ở tên miền gốc theo giao diện nhà cung cấp. Chỉ dùng AAAA khi IPv6 đã hoạt động đến đúng máy. Nếu dùng Cloudflare, chọn DNS only lúc thử đầu để đối chiếu IP. [Quản lý bản ghi DNS](https://developers.cloudflare.com/dns/manage-dns-records/how-to/create-dns-records/).

```powershell
ssh-keygen -t ed25519 -f "$HOME\.ssh\vimaru_vps"
Get-Content "$HOME\.ssh\vimaru_vps.pub"
```

Khi nhà cung cấp đã cài khóa công khai, kiểm tra DNS và kết nối. Lần đầu, đối chiếu fingerprint máy chủ với bảng điều khiển nhà cung cấp trước khi xác nhận. DNS có thể cần thời gian để bộ nhớ đệm cập nhật.

```powershell
Resolve-DnsName news.example.com -Type A
ssh -i "$HOME\.ssh\vimaru_vps" ubuntu@IP_VPS
```

### 11.4. Cài Docker Engine trên Ubuntu VPS

Sau SSH bạn đang dùng **Bash trên VPS**, khác với Ubuntu WSL tích hợp Docker Desktop. Kiểm tra `cat /etc/os-release`, `df -h` và `free -h`. Nếu `sudo docker version` và `sudo docker compose version` đã hoạt động thì bỏ qua phần cài đặt. Với máy đã chạy dịch vụ, kiểm tra xung đột gói, tên miền và cổng trước khi thay đổi. Các lệnh sau dành cho VPS Ubuntu mới, dựa trên [hướng dẫn Docker cho Ubuntu](https://docs.docker.com/engine/install/ubuntu/).

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl git openssl
sudo install -d -m 0755 /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
. /etc/os-release
printf 'Types: deb\nURIs: https://download.docker.com/linux/ubuntu\nSuites: %s\nComponents: stable\nArchitectures: %s\nSigned-By: /etc/apt/keyrings/docker.asc\n' "$VERSION_CODENAME" "$(dpkg --print-architecture)" | sudo tee /etc/apt/sources.list.d/docker.sources
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
sudo docker version
sudo docker compose version
```

Dùng `sudo docker` trong hướng dẫn VPS. Chỉ cấp quyền Docker cho người tin cậy vì thành viên nhóm docker có quyền tương đương root. [Quyền của nhóm Docker](https://docs.docker.com/engine/install/linux-postinstall/).

### 11.5. Cấu hình và chạy

Clone repo bằng người dùng thường. Repo private có thể dùng deploy key chỉ đọc, tách biệt với khóa dùng để SSH từ laptop. Không đặt mật khẩu hay access token vào URL clone. Kiểm tra `git rev-parse HEAD` đúng commit đã qua CI. Tạo `.env` ngay trên VPS, mỗi máy dùng bí mật riêng. Thay tên miền ở dòng DOMAIN trước khi chạy. Tránh dùng URL có `https://`, dấu gạch chéo hoặc cổng trong giá trị này.

```bash
git clone https://github.com/TEN_NHOM/TEN_REPO.git ~/vimaru
cd ~/vimaru
git rev-parse HEAD
if [ ! -e .env ]; then
  ( set -e
    umask 077
    jwt=$(openssl rand -hex 32)
    admin=$(openssl rand -hex 18)
    printf 'DOMAIN=news.example.com\nJWT_SECRET=%s\nADMIN_PASSWORD=%s\nJWT_EXPIRES_IN=2h\n' "$jwt" "$admin" > .env
  )
fi
chmod 600 .env
git check-ignore -v .env
sudo docker compose -f docker-compose.yml -f docker-compose.vps.yml config --quiet
sudo docker compose -f docker-compose.yml -f docker-compose.vps.yml up -d --build --wait --wait-timeout 180
sudo docker compose -f docker-compose.yml -f docker-compose.vps.yml ps
curl -fsS http://127.0.0.1:8080/api/health
curl -fsS http://127.0.0.1:8080/api/auth/health
```

Nếu `.env` đã có, dùng trình soạn thảo để đối chiếu các biến, đặc biệt `DOMAIN`. Dùng **cả hai tệp theo đúng thứ tự** khi thao tác với bản VPS. [Ghép các tệp Compose](https://docs.docker.com/compose/how-tos/multiple-compose-files/merge/). `Caddyfile` đọc `{$DOMAIN}` từ môi trường và chuyển tiếp đến Nginx. Caddy tự xin và gia hạn chứng chỉ khi DNS, quyền truy cập và các cổng thích hợp đã sẵn sàng. Hai volume giữ trạng thái Caddy. [Caddyfile](https://caddyserver.com/docs/caddyfile/concepts#environment-variables) và [Automatic HTTPS](https://caddyserver.com/docs/automatic-https).

### 11.6. Thử từ bên ngoài VPS

Từ PowerShell trên laptop, ở thư mục gốc dự án, dùng tên miền thật. Bước kiểm thử ngoài chỉ kiểm tra dữ liệu công khai và một POST rỗng bị từ chối. Script chặn `--crud` cho tên miền ngoài máy.

```powershell
curl.exe -I http://news.example.com
curl.exe -fsS https://news.example.com/api/health
curl.exe -fsS https://news.example.com/api/auth/health
$env:SITE_URL = "https://news.example.com"
node scripts/kiem-tra.mjs
Remove-Item Env:SITE_URL
```

Tắt Wi-Fi điện thoại, dùng 4G/5G mở tên miền. Kiểm tra HTTP chuyển sang HTTPS, chứng chỉ hợp lệ, tin tải được và `/admin` mở trực tiếp. Qua HTTPS, thử quản trị bằng dữ liệu thử rồi xóa. Chụp bản ghi DNS, địa chỉ tên miền, kết quả HTTPS, `ps` trên VPS và giao diện từ bên ngoài. Kết quả `curl 127.0.0.1` trên chính VPS chỉ chứng minh ứng dụng hoạt động nội bộ.

Nếu HTTPS lỗi, kiểm tra DNS A và AAAA, TCP 80/443, dịch vụ khác đã chiếm cổng hay chưa, log Caddy và kết quả curl nội bộ. Khi `/api/health` hoạt động mà giao diện lỗi, kiểm tra các URL trong Network tránh gọi về localhost hoặc dùng HTTP trong trang HTTPS.


## 12. Theo dõi, sao lưu và phục hồi

### 12.1. Chứng minh có theo dõi hệ thống

Từ Ubuntu VPS, vào `~/vimaru`. Với bản local chỉ dùng `docker compose` và bỏ `sudo` cùng hai cặp `-f`. Ở máy có nhiều dự án hãy chọn đúng thư mục.

```bash
cd ~/vimaru
sudo docker compose -f docker-compose.yml -f docker-compose.vps.yml ps
sudo docker compose -f docker-compose.yml -f docker-compose.vps.yml logs --since 10m --tail 60
sudo docker stats --no-stream
df -h
free -h
```

`ps` cho biết trạng thái container. `logs` hiển thị hoạt động và lỗi được ứng dụng ghi ra. `stats` cho biết CPU và RAM tại thời điểm đo. Docker driver `local` trong mẫu có cơ chế xoay log để giới hạn dung lượng. [Docker local logging](https://docs.docker.com/engine/logging/drivers/local/).

Để có minh chứng dễ giải thích, để một cửa sổ theo dõi log frontend bằng `logs -f frontend`. Tại máy khách gọi `/api/news` và chạy script kiểm tra 401. Đối chiếu thời gian, đường dẫn, 200 và 401 với access log Nginx. Ctrl+C chỉ thoát việc xem log. Che địa chỉ riêng tư nếu cần. Không bật ghi mật khẩu, request body hay header Authorization.

Nếu muốn có giám sát liên tục, cấu hình một dịch vụ kiểm tra HTTP bên ngoài định kỳ gọi `https://TEN_MIEN/api/health`, `/api/auth/health` và `/api/news?limit=1`. Theo dõi mã 200 và nội dung mong đợi, bật cảnh báo cho nhóm, thử thông báo ở môi trường thử. Theo dõi sức khỏe và cơ chế restart có mục đích riêng. `restart: unless-stopped` giúp khi tiến trình thoát hoặc daemon khởi động lại. Một container chỉ bị đánh dấu unhealthy chưa chắc khởi động lại.

### 12.2. Sao lưu file JSON

Trước khi cập nhật, chọn lúc không có người ghi. Tạo thư mục sao lưu ngoài repo và chép cả hai JSON bằng [docker compose cp](https://docs.docker.com/reference/cli/docker/compose/cp/). Tên thư mục dùng múi giờ UTC. Dừng ở bước lỗi đầu tiên và kiểm tra dung lượng. Lưu thêm một bản riêng tư ngoài VPS.

```bash
cd ~/vimaru
umask 077
backup="$HOME/vimaru-backups/$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$backup"
git rev-parse HEAD > "$backup/commit.txt"
sudo docker compose -f docker-compose.yml -f docker-compose.vps.yml cp backend:/app/data/news.json "$backup/news.json"
sudo docker compose -f docker-compose.yml -f docker-compose.vps.yml cp backend:/app/data/pages.json "$backup/pages.json"
sudo chown "$(id -u):$(id -g)" "$backup/"*.json
python3 -m json.tool "$backup/news.json" > /dev/null
python3 -m json.tool "$backup/pages.json" > /dev/null
ls -lh "$backup"
```

Giữ riêng cấu hình bí mật trong nơi lưu trữ bảo mật. Sao lưu JSON không chứa `.env` và không thay thế việc lưu cấu hình. Để thử khôi phục an toàn, tải bản sao về máy thử riêng rồi từ một bản clone phát triển đặt `DATA_DIR` của tiến trình backend trỏ đến **bản sao thứ hai** chứa hai JSON. Đăng nhập, đọc một tin có ID đã biết, thử tạo và xóa tin giả. Chỉ quyết định thay thế dữ liệu đang dùng sau khi có bản sao hiện tại, xác nhận người phụ trách và khoảng dừng ghi. Tránh chạy `down -v` trên VPS vì sẽ xóa cả dữ liệu và trạng thái chứng chỉ do Compose quản lý.

### 12.3. Cập nhật và quay lại phiên bản đã chạy tốt

Chỉ triển khai commit đã review và kiểm thử. Ghi lại commit đang chạy, kiểm tra không có sửa đổi cục bộ ngoài dự kiến và sao lưu trước. Từ VPS dùng các lệnh sau. Dừng ngay khi `git status` có thay đổi chưa hiểu hoặc commit mới chưa qua CI.

```bash
cd ~/vimaru
git status --short
git rev-parse HEAD
git fetch origin
git log -1 --oneline origin/main
```

Thay `MA_COMMIT_DA_KIEM_THU` bằng hash thật đã chọn sau khi so với Actions. Dùng một thư mục triển khai cố định để giữ cùng project và volume. `--detach` đặt repo ở commit cụ thể, nên lần cập nhật kế tiếp vẫn dùng fetch và chọn một commit mới.

```bash
git switch --detach MA_COMMIT_DA_KIEM_THU
sudo docker compose -f docker-compose.yml -f docker-compose.vps.yml config --quiet
sudo docker compose -f docker-compose.yml -f docker-compose.vps.yml up -d --build --wait --wait-timeout 180
sudo docker compose -f docker-compose.yml -f docker-compose.vps.yml ps
curl -fsS https://news.example.com/api/health
curl -fsS https://news.example.com/api/auth/health
curl -fsS 'https://news.example.com/api/news?limit=1'
```

Nếu có sửa nội dung Caddyfile, kiểm tra và reload bằng hai lệnh dưới. Nếu một file bind mount vẫn hiển thị nội dung cũ sau khi Git thay file, tạo lại riêng container Caddy bằng `up -d --force-recreate caddy` với đúng hai tệp Compose.

```bash
sudo docker compose -f docker-compose.yml -f docker-compose.vps.yml exec -T caddy caddy validate --config /etc/caddy/Caddyfile
sudo docker compose -f docker-compose.yml -f docker-compose.vps.yml exec -T caddy caddy reload --config /etc/caddy/Caddyfile
```

Nếu phiên bản mới lỗi, lấy hash cũ từ `commit.txt`, kiểm tra phiên bản đó có đủ hai file Compose, lặp lại quy trình với hash cũ rồi kiểm tra từ bên ngoài. Quay lại mã nguồn không tự phục hồi dữ liệu trong volume. Xem hướng dẫn [vận hành Caddy](https://caddyserver.com/docs/running).

**Trước bảo vệ** · Kiểm tra hạn VPS, DNS, HTTPS, dung lượng, website trên 4G và quyền đăng nhập của người demo. Giữ lại một bản local đã build, ảnh chụp các mốc và thông tin phiên bản để dự phòng mạng lớp học. Sau khi môn học kết thúc, thống nhất với nhóm về sao lưu, thời điểm ngừng dịch vụ và phí gia hạn.
