

const BOOK_TITLE="GEMGY";
// ẢNH BÌA SÁCH: bỏ file bia.jpg vào thư mục anh
const BOOK_COVER="anh/bia.jpg";

// CÁC TRANG: img = ảnh, text = chữ. Riêng trang 6 có thêm video.
// video: dán "data:video/mp4;base64,..." HOẶC tên file đặt cùng thư mục với file HTML, ví dụ "video.mp4"
const BOOK_PAGES=[
 {img:"anh/trang1.jpg", text:""},             // trang 1
 {img:"anh/trang2.jpg", text:""},             // trang 2
 {img:"anh/trang3.jpg", text:""},             // trang 3
 {img:"anh/trang4.jpg", text:""},             // trang 4
 {img:"anh/trang5.jpg", text:""},             // trang 5
 {video:"", img:"anh/trang6.jpg", text:""},   // trang 6 (trang cuối) - video
];
/* ====================== HẾT PHẦN SỬA ====================== */
if(location.protocol==="file:")BOOK_PAGES.forEach(p=>p.img="");
