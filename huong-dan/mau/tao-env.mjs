import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";

// Chạy tại thư mục chứa cả ba service. Chỉ tạo file mới, không in bí mật.
const args = process.argv.slice(2);
if (args.length > 1 || (args.length && args[0] !== "--node")) {
  throw new Error("Cách dùng: node tao-env.mjs [--node]");
}
for (const name of ["backend", "auth-service", "frontend"]) {
  if (!existsSync(name + "/package.json")) throw new Error("Chạy từ thư mục gốc dự án.");
}
const secret = randomBytes(32).toString("hex");
const password = randomBytes(18).toString("hex");
const shared = "JWT_SECRET=" + secret + "\n";
const auth = shared + "ADMIN_PASSWORD=" + password + "\nJWT_EXPIRES_IN=2h\n";
const files = args.includes("--node") ? [
  ["backend/.env", "PORT=4000\n" + shared],
  ["auth-service/.env", "PORT=5000\n" + auth],
  ["frontend/.env", "VITE_API_BASE_URL=http://localhost:4000/api\nVITE_AUTH_BASE_URL=http://localhost:5000/api\n"],
] : [[".env", auth]];

for (const [file] of files) {
  if (existsSync(file)) throw new Error(file + " đã có. Dừng để giữ cấu hình cũ. Hãy đối chiếu với mẫu.");
}
for (const [file, data] of files) {
  writeFileSync(file, data, { flag: "wx", mode: 0o600 });
  console.log("Đã tạo " + file);
}
