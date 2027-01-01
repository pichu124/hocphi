#!/usr/bin/env bash
# Cài và vận hành phần mềm học phí trên VPS Ubuntu/Debian đang có sẵn Caddy và các app khác.
# Hướng dẫn từng bước: docs/CAI-DAT-VPS.md. Cài xong thì gõ "hocphi" ở đâu cũng được.
# App chạy bằng tài khoản riêng "hocphi", chỉ nghe trong máy; Caddy lo tên miền và HTTPS.
set -Eeuo pipefail

MA=/opt/hocphi            # mã nguồn, thuộc root: app không tự sửa được mã của mình
DL=/var/lib/hocphi        # dữ liệu, chỉ tài khoản hocphi đọc được
TK=hocphi
DV=/etc/systemd/system/hocphi.service
CF=/etc/caddy/Caddyfile
DAU='# >>> hocphi' CUOI='# <<< hocphi'

loi() { printf '\n✘ %s\n' "$*" >&2; exit 1; }
buoc() { printf '\n▶ %s\n' "$*"; }
cong() { sed -n 's/^Environment=PORT=//p' "$DV" 2>/dev/null || true; }
chay() { (cd "$MA" && runuser -u "$TK" -- env HOME="$DL" DU_LIEU="$DL" TZ=Asia/Ho_Chi_Minh NODE_OPTIONS=--disable-warning=ExperimentalWarning "$@"); }
quan_tri() { chay node server/quan-tri.js "$@"; }
da_cai() { [ -f "$DV" ] || loi "Chưa cài. Chạy: sudo bash $MA/may-chu/hocphi.sh cai-dat <tên-miền>"; }
cho_len() {
  local i p; p="$(cong)"
  for ((i = 0; i < 15; i++)); do curl -fsS -m 3 "http://127.0.0.1:$p/api/suc-khoe" 2>/dev/null | grep -q '"ok":true' && return 0; sleep 1; done
  return 1
}
bat_lai() { systemctl restart hocphi && cho_len; }

cong_trong() {   # cổng nội bộ chưa app nào dùng
  local p; for p in $(seq 3200 3299); do ss -Hltn "sport = :$p" | grep -q . || { echo "$p"; return; }; done
  loi "Không còn cổng trống từ 3200 đến 3299"
}

viet_dich_vu() {
  cat > "$DV" <<U
[Unit]
Description=Hoc phi Casa dei Bambini
After=network.target

[Service]
User=$TK
Group=$TK
WorkingDirectory=$MA
Environment=NODE_ENV=production
Environment=HOST=127.0.0.1
Environment=PORT=$1
Environment=DU_LIEU=$DL
Environment=TZ=Asia/Ho_Chi_Minh
ExecStart=$(command -v node) --disable-warning=ExperimentalWarning server/index.js
Restart=always
RestartSec=5
UMask=0077
NoNewPrivileges=true
PrivateTmp=true
ProtectHome=true
ProtectSystem=strict
ReadWritePaths=$DL

[Install]
WantedBy=multi-user.target
U
}

noi_ten_mien() {   # chỉ thêm hoặc thay đúng khối của hocphi, các app khác giữ nguyên
  local ten="$1" p="$2" moi luu; moi="$(mktemp)"; luu="$CF.truoc-hocphi-$(date +%Y%m%d-%H%M%S)"
  sed "/^$DAU\$/,/^$CUOI\$/d" "$CF" > "$moi"
  if grep -vE '^[[:space:]]*#' "$moi" | grep -qF "$ten"; then rm -f "$moi"; loi "$CF đã có sẵn tên miền $ten cho app khác. Chưa đổi gì."; fi
  [ -z "$(tail -c1 "$moi")" ] || echo >> "$moi"
  printf '%s\n' "$DAU" "$ten {" '    encode zstd gzip' '    header -Server' "    reverse_proxy 127.0.0.1:$p" '}' "$CUOI" >> "$moi"
  if cmp -s "$moi" "$CF"; then rm -f "$moi"; return; fi
  cp -p "$CF" "$luu"; cat "$moi" > "$CF"; rm -f "$moi"
  # kiểm bằng tài khoản caddy: kiểm bằng root có thể tạo tệp nhật ký mà Caddy không ghi được
  if ! runuser -u caddy -- env HOME=/var/lib/caddy caddy validate --adapter caddyfile --config "$CF" >/tmp/hocphi-caddy.log 2>&1 || ! systemctl reload caddy; then
    cat "$luu" > "$CF"; systemctl reload caddy || true; tail -5 /tmp/hocphi-caddy.log >&2
    loi "Caddy không nhận cấu hình mới. Đã trả lại như cũ, các app khác không bị ảnh hưởng."
  fi
  echo "Đã thêm $ten vào Caddy. Bản cũ: $luu"
}

cai_dat() {
  local ten="${1:-}" p ip dns i
  [[ "$ten" =~ ^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$ ]] || loi "Thiếu hoặc sai tên miền. Ví dụ: cai-dat hocphi.ten-truong.edu.vn"
  buoc "1/4 Kiểm tra máy"
  [ "$(readlink -f "${BASH_SOURCE[0]}")" = "$MA/may-chu/hocphi.sh" ] || loi "Mã phải nằm ở $MA (git clone <kho> $MA)"
  for i in node git curl caddy ss runuser; do command -v "$i" >/dev/null || loi "Máy chưa có $i"; done
  [ -f "$CF" ] || loi "Không thấy $CF"
  node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=13)?0:1)' || loi "Cần Node 22.13 trở lên, máy đang có $(node -v)"
  id "$TK" >/dev/null 2>&1 || useradd --system --home-dir "$DL" --no-create-home --shell /usr/sbin/nologin "$TK"
  install -d -m 700 -o "$TK" -g "$TK" "$DL"
  runuser -u "$TK" -- "$(command -v node)" -v >/dev/null 2>&1 || loi "Tài khoản $TK không chạy được Node ở $(command -v node). Cần Node cài chung cho cả máy (NodeSource), không phải nvm."

  buoc "2/4 Bật dịch vụ"
  p="$(cong)"; p="${p:-$(cong_trong)}"; viet_dich_vu "$p"
  ln -sf "$MA/may-chu/hocphi.sh" /usr/local/bin/hocphi
  systemctl daemon-reload; systemctl enable hocphi
  bat_lai || { journalctl -u hocphi -n 30 --no-pager >&2 || true; loi "App không lên. Xem các dòng trên."; }
  echo "App đang chạy trong máy, cổng $p"

  buoc "3/4 Kiểm tra tên miền $ten"
  dns="$(getent ahostsv4 "$ten" | awk 'NR==1{print $1}' || true)"; ip="$(hostname -I)"
  if [ -z "$dns" ] || [[ " $ip " != *" $dns "* ]]; then
    echo "Tên miền đang trỏ về: ${dns:-(chưa có)}. Máy này: $ip"
    loi "App đã cài xong nhưng tên miền chưa trỏ về máy này. Thêm bản ghi A cho $ten, chờ vài phút rồi chạy lại đúng lệnh vừa rồi."
  fi

  buoc "4/4 Nối tên miền và HTTPS"
  noi_ten_mien "$ten" "$p"
  for ((i = 0; i < 30; i++)); do
    if curl -fsS -m 5 "https://$ten/api/suc-khoe" 2>/dev/null | grep -q '"ok":true'; then
      printf '\n✔ Xong: https://%s\n' "$ten"
      [ -n "$(quan_tri danh-sach)" ] || printf 'Tạo tài khoản đầu tiên:\n  sudo hocphi tao chutruong "Họ Tên" chu_truong FLC,HK,KM\n'
      return
    fi; sleep 2
  done
  loi "App chạy rồi nhưng https://$ten chưa mở được. Xem: sudo journalctl -u caddy -n 30 --no-pager"
}

cap_nhat() {
  da_cai; cd "$MA"
  [ -z "$(git status --porcelain --untracked-files=no)" ] || loi "Mã ở $MA có sửa tay, chưa cập nhật gì"
  local cu moi nhanh tam; cu="$(git rev-parse HEAD)"; nhanh="$(git rev-parse --abbrev-ref HEAD)"
  buoc "1/4 Lấy bản mới"; git fetch -q origin "$nhanh"; moi="$(git rev-parse FETCH_HEAD)"
  if [ "$cu" = "$moi" ]; then
    # khởi động lại luôn: lỡ có ai lấy mã bằng tay thì app cũng về đúng bản đang có trên máy
    bat_lai || loi "App không lên. Xem: sudo hocphi nhat-ky-may"; echo "Đang là bản mới nhất, app chạy bình thường."; return
  fi
  git merge-base --is-ancestor "$cu" "$moi" || loi "Bản mới không nối tiếp bản trên máy, chưa cập nhật gì"
  git log --oneline -10 "$cu..$moi"
  buoc "2/4 Chạy kiểm thử bản mới (app vẫn đang chạy bản cũ)"
  tam="$(mktemp -d)"; git archive "$moi" | tar -x -C "$tam"; chown -R "$TK:$TK" "$tam"
  if ! (cd "$tam" && runuser -u "$TK" -- env HOME="$tam" npm test >"$tam/kq.log" 2>&1); then tail -30 "$tam/kq.log" >&2; rm -rf "${tam:?}"; loi "Bản mới không qua kiểm thử, chưa đổi gì"; fi
  rm -rf "${tam:?}"
  buoc "3/4 Sao lưu"; quan_tri sao-luu
  buoc "4/4 Đổi sang bản mới"; git merge -q --ff-only "$moi"
  # khởi động hai lần: lỗi do lần chạy đầu ghi dữ liệu chỉ lộ ra ở lần thứ hai
  if ! bat_lai || ! bat_lai; then
    journalctl -u hocphi -n 30 --no-pager >&2 || true; git reset -q --hard "$cu"
    if bat_lai; then loi "Bản mới không lên, ĐÃ QUAY LẠI bản cũ, app đang chạy bình thường"; else loi "Bản mới không lên và bản cũ cũng không lên, cần người xem ngay"; fi
  fi
  printf '\n✔ Đã cập nhật: %s\n' "$(git log --oneline -1)"
}

nap() {
  da_cai; [ -f "${1:-}" ] || loi "Không thấy file ${1:-}"
  local t="$DL/nap-tam.json" kq=0; install -m 600 -o "$TK" -g "$TK" "$1" "$t"; shift
  quan_tri sao-luu; quan_tri nap "$t" "$@" || kq=$?; rm -f "$t"; return "$kq"
}

lay_sao_luu() {   # chép bản sao lưu mới ra thư mục nhà của người gọi, để tải về máy tính
  da_cai; local nguoi="${SUDO_USER:-root}" nha f dich; nha="$(getent passwd "$nguoi" | cut -d: -f6)"
  f="$(quan_tri sao-luu)"; dich="$nha/hocphi-$(date +%Y%m%d-%H%M).db"
  install -m 600 -o "$nguoi" -g "$(id -gn "$nguoi")" "$f" "$dich"; echo "$dich"
}

khoi_phuc() {
  da_cai; [ -f "${1:-}" ] || { ls -1 "$DL/sao-luu" 2>/dev/null || true; loi "Ghi rõ file cần khôi phục, ví dụ: sudo hocphi khoi-phuc $DL/sao-luu/<tên file>"; }
  local t="$DL/khoi-phuc-tam.db" giu x; giu="$DL/truoc-khoi-phuc-$(date +%Y%m%d-%H%M%S)"
  install -m 600 -o "$TK" -g "$TK" "$1" "$t"
  if ! chay node -e 'const {DatabaseSync}=require("node:sqlite");const d=new DatabaseSync(process.argv[1]);if(d.prepare("PRAGMA integrity_check").get().integrity_check!=="ok")throw 1;d.prepare("SELECT count(*) FROM tai_lieu").get();d.prepare("SELECT count(*) FROM nguoi_dung").get();d.exec("DELETE FROM phien");d.close()' "$t" 2>/dev/null; then rm -f "$t"; loi "File này không phải bản sao lưu học phí hoặc đã hỏng. Chưa đổi gì."; fi
  systemctl stop hocphi; install -d -m 700 -o "$TK" -g "$TK" "$giu"
  for x in hocphi.db hocphi.db-wal hocphi.db-shm; do [ ! -e "$DL/$x" ] || mv "$DL/$x" "$giu/"; done
  rm -f "$t-wal" "$t-shm"; mv "$t" "$DL/hocphi.db"
  bat_lai || loi "App không lên sau khi khôi phục. Dữ liệu trước đó còn nguyên ở $giu"
  echo "✔ Đã khôi phục, mọi người phải đăng nhập lại. Dữ liệu trước đó giữ ở $giu"
  echo; echo "Tài khoản và mật khẩu cũng trở về thời điểm sao lưu. Kiểm tra danh sách dưới đây,"
  echo "người đã nghỉ việc thì khóa lại: sudo hocphi khoa <tên-đăng-nhập>"
  quan_tri danh-sach || true
}

chinh() {
  [ "$(id -u)" = 0 ] || exec sudo bash "$(readlink -f "${BASH_SOURCE[0]}")" "$@"
  local lenh="${1:-}"; [ $# = 0 ] || shift
  case "$lenh" in
    cai-dat) cai_dat "$@" ;;
    cap-nhat) cap_nhat ;;
    nap) nap "$@" ;;
    lay-sao-luu) lay_sao_luu ;;
    khoi-phuc) khoi_phuc "$@" ;;
    trang-thai) da_cai; if cho_len; then echo "App đang chạy: $(git -C "$MA" log --oneline -1)"; else echo "APP KHÔNG CHẠY"; fi; ls -1t "$DL/sao-luu" | head -3 | sed 's/^/Sao lưu: /'; df -h "$DL" | tail -1 | awk '{print "Ổ đĩa đã dùng "$5", còn "$4}' ;;
    nhat-ky-may) journalctl -u hocphi -n 50 --no-pager ;;
    tao|mat-khau|khoa|mo-khoa|danh-sach|nhat-ky|sao-luu) da_cai; quan_tri "$lenh" "$@" ;;
    *) cat <<'H'
sudo hocphi <lệnh>
  tao <tên-đăng-nhập> "<Họ tên>" <chu_truong|ke_toan|quan_ly|tuyen_sinh> <FLC,HK,KM>
  mat-khau <tên-đăng-nhập>     cấp lại mật khẩu tạm
  khoa | mo-khoa <tên-đăng-nhập>
  danh-sach                    danh sách tài khoản
  nhat-ky [đường dẫn] [số dòng]  ai sửa gì, lúc nào
  nap <file.json> [--ghi-de]   nạp file sao lưu tải từ bản trên trình duyệt
  sao-luu | lay-sao-luu        sao lưu ngay | sao lưu và chép ra thư mục nhà để tải về
  khoi-phuc <file.db>          khôi phục (dữ liệu hiện tại được giữ lại)
  cap-nhat                     lấy bản mới, hỏng thì tự quay lại bản cũ
  trang-thai | nhat-ky-may     app có chạy không | xem lỗi
H
    ;;
  esac
}
chinh "$@"; exit
