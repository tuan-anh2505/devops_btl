// Node.js 22. Mặc định chỉ đọc và thử gửi một yêu cầu rỗng, không có token.
const flags = process.argv.slice(2);
const direct = flags.includes("--node");
const crud = flags.includes("--crud");

class LoiKiemTra extends Error {}
function check(ok, message) {
  if (!ok) throw new LoiKiemTra(message);
}

async function request(base, path, { method = "GET", status = 200, data, token } = {}) {
  const label = `${method} ${path}`;
  const headers = { Accept: "application/json" };
  if (data) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(base + path, {
    method, headers, body: JSON.stringify(data),
    redirect: "error", signal: AbortSignal.timeout(10_000),
  }).catch(() => {
    throw new LoiKiemTra(`${label} không kết nối được, quá hạn hoặc bị chuyển hướng.`);
  });
  check(response.status === status, `${label} trả về ${response.status}, cần ${status}.`);
  const type = response.headers.get("content-type") || "";
  check(/^application\/json\b/i.test(type), `${label} cần trả về application/json.`);
  const json = await response.json().catch(() => null);
  check(json && typeof json === "object" && !Array.isArray(json), `${label} thiếu đối tượng JSON hợp lệ.`);
  console.log(`${label} → ${status}`);
  return json;
}

async function testCrud(api, auth) {
  const { token } = await request(auth, "/api/auth/login", {
    method: "POST", data: { password: process.env.ADMIN_PASSWORD },
  });
  check(typeof token === "string" && token.length, "Đăng nhập thiếu token.");
  const title = "Bài kiểm thử " + crypto.randomUUID();
  const created = await request(api, "/api/news", {
    method: "POST", status: 201, token, data: { title, content: "Nội dung thử" },
  });
  check(Number.isSafeInteger(created.id) && created.id > 0 && created.title === title,
    "Không xác định được bài vừa tạo. Hãy kiểm tra dữ liệu thử.");
  const path = "/api/news/" + created.id;
  const content = "Nội dung đã sửa";
  try {
    const updated = await request(api, path, { method: "PUT", token, data: { content } });
    check(updated.id === created.id && updated.content === content, "PUT chưa cập nhật đúng bài.");
    const read = await request(api, path);
    check(read.id === created.id && read.title === title && read.content === content,
      "Đọc lại bài không khớp với thay đổi.");
  } finally {
    // ID có thể được dùng lại. Kiểm tra dấu nhận diện trước khi xóa.
    const current = await request(api, path);
    check(current.id === created.id && current.title === title, "Dừng xóa vì bài đã thay đổi.");
    const removed = await request(api, path, { method: "DELETE", token });
    check(removed.id === created.id && removed.title === title, "Phản hồi xóa sai bài.");
  }
  await request(api, path, { status: 404 });
}

async function main() {
  check(flags.every(f => ["--node", "--crud"].includes(f)), "Chỉ hỗ trợ --node và --crud.");
  const site = new URL(direct ? "http://127.0.0.1:4000" : process.env.SITE_URL || "http://127.0.0.1:8080");
  check(["http:", "https:"].includes(site.protocol) && !site.username && !site.password &&
    site.pathname === "/" && !site.search && !site.hash, "SITE_URL chỉ gồm giao thức HTTP(S), tên máy và cổng.");
  if (crud) {
    if (site.hostname === "localhost") site.hostname = "127.0.0.1";
    check(["127.0.0.1", "[::1]"].includes(site.hostname), "--crud chỉ chạy trên máy cục bộ.");
    check(process.env.ADMIN_PASSWORD, "Cần đặt ADMIN_PASSWORD để chạy --crud.");
  }
  const api = site.origin;
  const auth = direct ? "http://127.0.0.1:5000" : api;
  const backend = await request(api, "/api/health");
  check(backend.status === "ok" && backend.service === "vimaru-news-backend", "Sai dịch vụ tin tức.");
  const login = await request(auth, direct ? "/api/health" : "/api/auth/health");
  check(login.status === "ok" && login.service === "vimaru-auth-service", "Sai dịch vụ đăng nhập.");
  const pages = await request(api, "/api/pages");
  check(pages.school?.name && Array.isArray(pages.faculties) && Array.isArray(pages.institutes),
    "Thiếu thông tin trường, khoa hoặc viện.");
  const news = await request(api, "/api/news");
  check(Array.isArray(news.items) && Number.isInteger(news.pagination?.total), "Danh sách tin sai cấu trúc.");
  await request(api, "/api/news", { method: "POST", status: 401, data: {} });
  if (crud) await testCrud(api, auth);
  console.log("Tất cả kiểm tra đều đạt.");
}

main().catch(error => {
  console.error("Lỗi kiểm tra.", error instanceof LoiKiemTra ? error.message : "Hãy kiểm tra SITE_URL và cấu hình.");
  process.exitCode = 1;
});
