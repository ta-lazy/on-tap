// =========================================================================
// DỮ LIỆU ĐỀ THI MẪU GỐC & CÁC ĐỀ THI THỬ LARAVEL (90 PHÚT — 30 TN + 2 TL)
// - Đề mẫu gốc: DeMauLapTrinhWebVoiLaravelFramework.pdf (Trường CĐ Lý Tự Trọng)
// - Đề thi thử số 1 – 5: Rút phân tầng không trùng lặp từ ngân hàng 484 câu
//   Laravel kết hợp các đề tự luận trong bộ 25 đề ôn tập lý thuyết.
// =========================================================================

const SAMPLE_ORIGINAL_MCQ = [
  {
    id: "sample_1",
    num: 1,
    question: "Trong Laravel, để định nghĩa một route cơ bản sử dụng phương thức GET, cú pháp nào sau đây là đúng?",
    options: [
      "Route::get('/home', 'HomeController@index');",
      "Route::make('/home', 'HomeController@index');",
      "Route::view('/home', 'home.index');",
      "Route::post('/home', 'HomeController@index');"
    ],
    answer: 0,
    explanation: "Route::get() là cú pháp chuẩn để định nghĩa một route xử lý yêu cầu HTTP GET trỏ tới Controller trong Laravel."
  },
  {
    id: "sample_2",
    num: 2,
    question: "Trong Laravel, để định nghĩa route với tên (name) là 'profile', cú pháp nào sau đây là đúng?",
    options: [
      "Route::get('/user/profile')->name('profile');",
      "Route::get('/user/profile')->as('profile');",
      "Route::post('/user/profile')->alias('profile');",
      "Route::put('/user/profile')->title('profile');"
    ],
    answer: 0,
    explanation: "Phương thức ->name('profile') được nối vào định nghĩa route để đặt tên cho route (Named Route)."
  },
  {
    id: "sample_3",
    num: 3,
    question: "Cách nào sau đây là đúng để truyền tham số động {id} vào route trong Laravel?",
    options: [
      "Route::get('/user/{id}', function($id) {});",
      "Route::get('/user/{id}', function($name) {});",
      "Route::post('/user/{id}', function($id) {});",
      "Route::get('/user/id', function($id) {});"
    ],
    answer: 0,
    explanation: "Tham số động được bao trong cặp ngoặc nhọn {id} trên URI và truyền tương ứng vào hàm closure function($id) {}."
  },
  {
    id: "sample_4",
    num: 4,
    question: "Trong Laravel, làm thế nào để truyền tham số không bắt buộc trong route?",
    options: [
      "Route::get('/user/{id?}', function($id = null) {});",
      "Route::get('/user/{id}', function($id = 0) {});",
      "Route::post('/user/{id?}', function($id) {});",
      "Route::get('/user/{id=default}', function($id) {});"
    ],
    answer: 0,
    explanation: "Thêm dấu hỏi chấm (?) sau tên tham số {id?} và gán giá trị mặc định (như $id = null) trong tham số hàm xử lý."
  },
  {
    id: "sample_5",
    num: 5,
    question: "Để áp dụng một ràng buộc biểu thức chính quy (Regular Expression) cho một tham số route trong Laravel, cú pháp nào sau đây là đúng?",
    options: [
      "Route::get('/user/{name}', function($name) {})->where('name', '[A-Za-z]+');",
      "Route::post('/user/{name}', function($name) {})->regex('name', '[A-Za-z]+');",
      "Route::put('/user/{name}', function($name) {})->match('name', '[A-Za-z]+');",
      "Route::get('/user/{name}', function($name) {})->with('name', '[A-Za-z]+');"
    ],
    answer: 0,
    explanation: "Phương thức ->where('ten_tham_so', 'bieu_thuc_chinh_quy') dùng để ràng buộc định dạng tham số route bằng Regex."
  },
  {
    id: "sample_6",
    num: 6,
    question: "Trong Blade template, cú pháp nào sau đây dùng để in ra giá trị của biến $name mà không bị mã hóa HTML?",
    options: [
      "{{ $name }}",
      "{!! $name !!}",
      "{{!! $name !!}}",
      "{$name}"
    ],
    answer: 1,
    explanation: "Cú pháp {!! $name !!} hiển thị dữ liệu thô (unescaped HTML), còn {{ $name }} sẽ tự động mã hóa qua htmlspecialchars để chống XSS."
  },
  {
    id: "sample_7",
    num: 7,
    question: "Câu lệnh nào sau đây dùng để kiểm tra xem một biến có tồn tại trong Blade template?",
    options: [
      "@isset($variable)",
      "@if($variable)",
      "@has($variable)",
      "@exists($variable)"
    ],
    answer: 0,
    explanation: "Directive @isset($variable) ... @endisset trong Blade dùng để kiểm tra biến đã được khai báo và khác null."
  },
  {
    id: "sample_8",
    num: 8,
    question: "Trong Blade template, để kế thừa layout từ một template có tên là 'master', cú pháp nào sau đây là đúng?",
    options: [
      "@extends('master')",
      "@parent('master')",
      "@layout('master')",
      "@include('master')"
    ],
    answer: 0,
    explanation: "Directive @extends('master') khai báo view hiện tại kế thừa khung giao diện từ layout 'master'."
  },
  {
    id: "sample_9",
    num: 9,
    question: "Để tạo một phần tử điều kiện trong Blade template, cú pháp nào sau đây là đúng?",
    options: [
      "@if ($condition) @endif",
      "@condition($condition) @endcondition",
      "@when($condition) @endwhen",
      "@unless($condition) @endunless"
    ],
    answer: 0,
    explanation: "@if ($condition) ... @endif là cú pháp điều kiện cơ bản chuẩn trong Blade (lưu ý @unless cũng có trong Blade nhưng mang nghĩa phủ định: nếu điều kiện sai)."
  },
  {
    id: "sample_10",
    num: 10,
    question: "Cách nào sau đây để bao gồm một template khác trong Blade template?",
    options: [
      "@include('header')",
      "@add('header')",
      "@insert('header')",
      "@require('header')"
    ],
    answer: 0,
    explanation: "Directive @include('header') dùng để nhúng nội dung của một Blade sub-view vào vị trí hiện tại."
  },
  {
    id: "sample_11",
    num: 11,
    question: "Trong Laravel, Route::resource() tạo ra bao nhiêu route mặc định?",
    options: [
      "4",
      "5",
      "7",
      "8"
    ],
    answer: 2,
    explanation: "Route::resource() tự động tạo 7 route CRUD mặc định: index, create, store, show, edit, update và destroy."
  },
  {
    id: "sample_12",
    num: 12,
    question: "Câu lệnh nào dưới đây dùng để đăng ký một route có tên là 'edit-user' với phương thức PUT?",
    options: [
      "Route::put('/user/edit', 'UserController@edit')->name('edit-user');",
      "Route::post('/user/edit', 'UserController@edit')->name('edit-user');",
      "Route::patch('/user/edit', 'UserController@edit')->name('edit-user');",
      "Route::get('/user/edit', 'UserController@edit')->name('edit-user');"
    ],
    answer: 0,
    explanation: "Dùng Route::put(...) để đăng ký phương thức HTTP PUT và nối ->name('edit-user') để đặt tên cho route."
  },
  {
    id: "sample_13",
    num: 13,
    question: "Trong Laravel, để định nghĩa một route nhóm (group) với prefix 'admin', cú pháp nào sau đây là đúng?",
    options: [
      "Route::group(['prefix' => 'admin'], function () {});",
      "Route::prefix('admin')->group(function () {});",
      "Route::prefix('admin', function () {});",
      "Cả A và B đều đúng."
    ],
    answer: 3,
    explanation: "Cả cú pháp mảng Route::group(['prefix' => 'admin'], ...) và cú pháp fluent Route::prefix('admin')->group(...) đều hợp lệ trong Laravel."
  },
  {
    id: "sample_14",
    num: 14,
    question: "Trong Blade template, để in ra một chuỗi JSON từ một mảng PHP, cú pháp nào là đúng?",
    options: [
      "{{ json_encode($array) }}",
      "{{ json($array) }}",
      "{!! json($array) !!}",
      "{!! encode_json($array) !!}"
    ],
    answer: 0,
    explanation: "Hàm PHP chuẩn để chuyển mảng sang JSON là json_encode($array). Các hàm json() và encode_json() không tồn tại trong PHP (ngoài ra Blade có directive @json($array))."
  },
  {
    id: "sample_15",
    num: 15,
    question: "Câu lệnh nào sau đây dùng để tạo route với nhiều phương thức HTTP trong Laravel?",
    options: [
      "Route::match(['get', 'post'], '/user', 'UserController@index');",
      "Route::both(['get', 'post'], '/user', 'UserController@index');",
      "Route::with(['get', 'post'], '/user', 'UserController@index');",
      "Route::allow(['get', 'post'], '/user', 'UserController@index');"
    ],
    answer: 0,
    explanation: "Route::match(['get', 'post'], ...) cho phép một route phản hồi nhiều phương thức HTTP được liệt kê."
  },
  {
    id: "sample_16",
    num: 16,
    question: "Trong Laravel, để thực hiện validation trực tiếp trong controller, phương thức nào dưới đây là đúng?",
    options: [
      "Validator::check($request, [...])",
      "Request::validate($rules);",
      "$this->validate($request, [...])",
      "FormRequest::validate($rules);"
    ],
    answer: 2,
    explanation: "Controller kế thừa trait ValidatesRequests nên có thể gọi trực tiếp $this->validate($request, [...]) (hoặc $request->validate([...]))."
  },
  {
    id: "sample_17",
    num: 17,
    question: "Trong Laravel, cú pháp nào dưới đây để sử dụng Form Request cho validation trong controller?",
    options: [
      "public function store(UserRequest $request) {}",
      "public function store(FormRequest $request) {}",
      "public function store(Request $request) { $request->validate(); }",
      "public function store(UserFormRequest $request) {}"
    ],
    answer: 0,
    explanation: "Để dùng Form Request, ta type-hint lớp Form Request cụ thể (theo quy ước đặt tên chuẩn là UserRequest) vào phương thức của Controller để Laravel tự động kiểm tra trước khi vào hàm."
  },
  {
    id: "sample_18",
    num: 18,
    question: "Trong Blade template, để lặp qua một mảng và hiển thị từng giá trị của nó, cú pháp nào sau đây là đúng?",
    options: [
      "@for ($item in $items)",
      "@each ($item in $items)",
      "@foreach ($items as $item)",
      "@while ($item in $items)"
    ],
    answer: 2,
    explanation: "Cú pháp vòng lặp chuẩn trong Blade/PHP để duyệt mảng hoặc Collection là @foreach ($items as $item) ... @endforeach."
  },
  {
    id: "sample_19",
    num: 19,
    question: "Câu lệnh nào dưới đây dùng để trả về một response với mã trạng thái HTTP 404 trong Laravel?",
    options: [
      "return response()->status(404);",
      "return response()->notFound();",
      "abort(404);",
      "return response()->json([], 404);"
    ],
    answer: 2,
    explanation: "Helper abort(404); là cách chuẩn để ngắt luồng xử lý và trả về phản hồi lỗi HTTP 404 Not Found trong Laravel (phương án D cũng trả JSON mã 404 nhưng chuyên dùng cho API)."
  },
  {
    id: "sample_20",
    num: 20,
    question: "Trong Laravel, để kiểm tra xem một request có phương thức POST hay không, cú pháp nào sau đây là đúng?",
    options: [
      "if ($request->isMethod('post')) {}",
      "if ($request->method('post')) {}",
      "if ($request->checkMethod('post')) {}",
      "if ($request->methodIs('post')) {}"
    ],
    answer: 0,
    explanation: "Phương thức $request->isMethod('post') kiểm tra xem phương thức HTTP của yêu cầu hiện tại có khớp với 'post' hay không."
  },
  {
    id: "sample_21",
    num: 21,
    question: "Trong Blade template, cú pháp nào dưới đây dùng để kiểm tra xem một biến có rỗng hay không?",
    options: [
      "@if (isEmpty($variable))",
      "@if ($variable->isEmpty())",
      "@empty($variable)",
      "@isset($variable)"
    ],
    answer: 2,
    explanation: "Directive @empty($variable) ... @endempty là cú pháp Blade chuẩn để kiểm tra biến rỗng (tương đương empty() của PHP, dùng được cho mọi kiểu biến)."
  },
  {
    id: "sample_22",
    num: 22,
    question: "Để chạy các Migration chưa được thực hiện, lệnh nào sau đây được sử dụng?",
    options: [
      "php artisan migrate",
      "php artisan migrate:run",
      "php artisan migrate:refresh",
      "php artisan migrate:install"
    ],
    answer: 0,
    explanation: "Lệnh php artisan migrate thực thi tất cả các file migration chưa chạy để cập nhật cấu trúc cơ sở dữ liệu."
  },
  {
    id: "sample_23",
    num: 23,
    question: "Khi sử dụng Blueprint trong Migration, phương thức nào được sử dụng để chỉ định kiểu dữ liệu là chuỗi ký tự?",
    options: [
      "string()",
      "text()",
      "varchar()",
      "char()"
    ],
    answer: 0,
    explanation: "Phương thức $table->string('column') trong Blueprint tạo cột kiểu VARCHAR để lưu chuỗi ký tự."
  },
  {
    id: "sample_24",
    num: 24,
    question: "Phương thức nào được sử dụng để tạo dữ liệu giả trong Laravel?",
    options: [
      "Seeder",
      "Factory",
      "Migration",
      "Blueprint"
    ],
    answer: 1,
    explanation: "Model Factory (kết hợp thư viện Faker) được dùng để định nghĩa và sinh dữ liệu giả (fake data); còn Seeder dùng để chạy việc nạp dữ liệu vào cơ sở dữ liệu."
  },
  {
    id: "sample_25",
    num: 25,
    question: "Khi sử dụng Eloquent ORM, phương thức nào được sử dụng để lấy model theo ID?",
    options: [
      "find()",
      "get()",
      "search()",
      "findOrFail()"
    ],
    answer: 0,
    explanation: "Model::find($id) là phương thức cơ bản chuẩn của Eloquent để tìm bản ghi theo khóa chính ID (findOrFail() cũng tìm theo ID nhưng ném ngoại lệ 404 nếu không tìm thấy)."
  },
  {
    id: "sample_26",
    num: 26,
    question: "Trong Laravel, phương thức nào được sử dụng để đăng ký Middleware trong app/Http/Kernel.php?",
    options: [
      "addMiddleware()",
      "registerMiddleware()",
      "middleware()",
      "pushMiddleware()"
    ],
    answer: 3,
    explanation: "Lớp Illuminate\\Foundation\\Http\\Kernel cung cấp phương thức pushMiddleware() để đăng ký thêm middleware vào cuối ngăn xếp global middleware (bên cạnh việc khai báo trong các mảng $middleware, $middlewareGroups, $routeMiddleware)."
  },
  {
    id: "sample_27",
    num: 27,
    question: "Khi một Middleware cần được chạy sau khi phản hồi đã được gửi đến người dùng, bạn nên sử dụng phương thức nào?",
    options: [
      "handle()",
      "before()",
      "terminate()",
      "after()"
    ],
    answer: 2,
    explanation: "Phương thức terminate($request, $response) trong Terminable Middleware được thực thi sau khi phản hồi HTTP đã được gửi tới client."
  },
  {
    id: "sample_28",
    num: 28,
    question: "Để kiểm tra nếu người dùng hiện tại đã đăng nhập, phương thức nào trong Laravel được sử dụng?",
    options: [
      "Auth::check()",
      "Auth::loggedIn()",
      "Auth::isAuthenticated()",
      "Auth::status()"
    ],
    answer: 0,
    explanation: "Auth::check() trả về true nếu người dùng hiện tại đã được xác thực (đăng nhập) và false nếu chưa."
  },
  {
    id: "sample_29",
    num: 29,
    question: "Trong Laravel, phương thức nào được sử dụng để kiểm tra quyền truy cập của người dùng đến một tài nguyên cụ thể?",
    options: [
      "authorize()",
      "can()",
      "allows()",
      "checkAccess()"
    ],
    answer: 1,
    explanation: "Phương thức $user->can('action', $model) trên đối tượng người dùng dùng để kiểm tra quyền truy cập đến một tài nguyên cụ thể (cùng logic với câu 37 & 57 trong ngân hàng Laravel)."
  },
  {
    id: "sample_30",
    num: 30,
    question: "Để xác định chính xác người dùng nào có thể thực hiện một hành động cụ thể, bạn nên sử dụng phương pháp nào?",
    options: [
      "Middleware",
      "Authentication",
      "Authorization",
      "Validation"
    ],
    answer: 2,
    explanation: "Authorization (Phân quyền — thông qua Gates và Policies) xác định người dùng có quyền thực hiện hành động cụ thể nào hay không; còn Authentication chỉ xác thực danh tính đăng nhập."
  }
];

const LARAVEL_MOCK_EXAMS = [
  {
    id: "sample-original",
    code: "ĐỀ MẪU GỐC",
    isOfficialSample: true,
    title: "Đề Thi (Mẫu) Kết Thúc Môn Học — Laravel Framework",
    subtitle: "Trường CĐ Lý Tự Trọng TP.HCM · 30 câu trắc nghiệm gốc PDF + Tự luận Đề 25",
    durationMinutes: 90,
    mcqQuestions: SAMPLE_ORIGINAL_MCQ,
    theoryExamId: 25
  },
  {
    id: "mock-1",
    code: "ĐỀ THI THỬ 01",
    isOfficialSample: false,
    title: "Đề Thi Thử Số 1 — Tổng Hợp Ngân Hàng Laravel",
    subtitle: "30 câu phân bổ đều 10 chuyên đề từ ngân hàng 484 câu + Tự luận Đề 1 (Bài viết tin tức)",
    durationMinutes: 90,
    bankQuestionIds: [101, 116, 131, 146, 161, 174, 187, 201, 216, 231, 246, 261, 274, 287, 301, 316, 331, 346, 361, 381, 401, 421, 434, 447, 461, 473, 72, 86, 1, 36],
    theoryExamId: 1
  },
  {
    id: "mock-2",
    code: "ĐỀ THI THỬ 02",
    isOfficialSample: false,
    title: "Đề Thi Thử Số 2 — Tổng Hợp Ngân Hàng Laravel",
    subtitle: "30 câu phân bổ đều 10 chuyên đề từ ngân hàng 484 câu + Tự luận Đề 2 (Danh mục sản phẩm)",
    durationMinutes: 90,
    bankQuestionIds: [104, 119, 134, 149, 163, 177, 190, 204, 219, 234, 249, 263, 277, 290, 304, 319, 334, 349, 365, 385, 405, 423, 437, 450, 463, 475, 74, 89, 8, 43],
    theoryExamId: 2
  },
  {
    id: "mock-3",
    code: "ĐỀ THI THỬ 03",
    isOfficialSample: false,
    title: "Đề Thi Thử Số 3 — Tổng Hợp Ngân Hàng Laravel",
    subtitle: "30 câu phân bổ đều 10 chuyên đề từ ngân hàng 484 câu + Tự luận Đề 5 (Sản phẩm & Bình luận)",
    durationMinutes: 90,
    bankQuestionIds: [107, 122, 137, 152, 166, 179, 193, 207, 222, 237, 252, 266, 279, 293, 307, 322, 337, 352, 369, 389, 409, 426, 439, 453, 465, 477, 77, 92, 15, 50],
    theoryExamId: 5
  },
  {
    id: "mock-4",
    code: "ĐỀ THI THỬ 04",
    isOfficialSample: false,
    title: "Đề Thi Thử Số 4 — Tổng Hợp Ngân Hàng Laravel",
    subtitle: "30 câu phân bổ đều 10 chuyên đề từ ngân hàng 484 câu + Tự luận Đề 7 (Đơn hàng & Sanctum)",
    durationMinutes: 90,
    bankQuestionIds: [110, 125, 140, 155, 169, 182, 195, 210, 225, 240, 255, 269, 282, 295, 310, 325, 340, 355, 373, 393, 413, 429, 442, 455, 468, 480, 80, 95, 22, 57],
    theoryExamId: 7
  },
  {
    id: "mock-5",
    code: "ĐỀ THI THỬ 05",
    isOfficialSample: false,
    title: "Đề Thi Thử Số 5 — Tổng Hợp Ngân Hàng Laravel",
    subtitle: "30 câu phân bổ đều 10 chuyên đề từ ngân hàng 484 câu + Tự luận Đề 11 (Giỏ hàng & Thanh toán)",
    durationMinutes: 90,
    bankQuestionIds: [113, 128, 143, 158, 171, 185, 198, 213, 228, 243, 258, 271, 285, 298, 313, 328, 343, 358, 377, 397, 417, 431, 445, 458, 470, 482, 83, 98, 29, 64],
    theoryExamId: 11
  }
];
