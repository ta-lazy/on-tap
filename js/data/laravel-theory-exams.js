// =========================================================================
// DỮ LIỆU 25 ĐỀ ÔN TẬP THI VIẾT MÔN LÝ THUYẾT LARAVEL
// Nguồn: Cau Hoi On Tap Thi Viet Mon Ly Thuyet.pdf (Đề ôn tập số 1 – 25)
// =========================================================================
const LARAVEL_THEORY_EXAMS = [
  {
    id: 1,
    page: 1,
    title: "Xây dựng hệ thống quản lý bài viết tin tức cho trang báo điện tử.",
    tags: ["Route", "Controller", "Validation", "Migration", "Middleware"],
    parts: [
      {
        num: 1,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Viết đoạn mã định nghĩa Route và phương thức store trong PostController để tiếp nhận dữ liệu tiêu đề và nội dung bài viết gửi lên từ form.",
            solutionNote: "Khai báo Route POST trong routes/web.php trỏ tới PostController@store và đọc dữ liệu qua đối tượng Request.",
            solutionCode: `// routes/web.php
use App\\Http\\Controllers\\PostController;

Route::post('/posts', [PostController::class, 'store'])->name('posts.store');

// app/Http/Controllers/PostController.php
namespace App\\Http\\Controllers;

use Illuminate\\Http\\Request;
use App\\Models\\Post;

class PostController extends Controller
{
    public function store(Request $request)
    {
        $title = $request->input('title');
        $content = $request->input('content');

        Post::create([
            'title'   => $title,
            'content' => $content,
            'user_id' => auth()->id(),
        ]);

        return redirect()->route('posts.index')->with('success', 'Đăng bài viết thành công!');
    }
}`
          },
          {
            label: "b",
            points: 1,
            prompt: "Áp dụng cơ chế Validation bắt buộc title không được trống, tối thiểu 10 ký tự và content không được trống.",
            solutionNote: "Sử dụng $request->validate() ngay đầu phương thức store() với các rule required và min:10.",
            solutionCode: `public function store(Request $request)
{
    $validated = $request->validate([
        'title'   => 'required|string|min:10',
        'content' => 'required|string',
    ], [
        'title.required'   => 'Tiêu đề bài viết không được để trống.',
        'title.min'        => 'Tiêu đề phải có tối thiểu 10 ký tự.',
        'content.required' => 'Nội dung bài viết không được để trống.',
    ]);

    $validated['user_id'] = auth()->id();
    Post::create($validated);

    return redirect()->back()->with('success', 'Lưu bài viết thành công!');
}`
          }
        ]
      },
      {
        num: 2,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Viết câu lệnh Migration tạo bảng posts có các trường id, title, content, user_id (khóa ngoại liên kết bảng users).",
            solutionNote: "Tạo migration bằng php artisan make:migration create_posts_table và khai báo khóa ngoại foreignId('user_id')->constrained('users')->onDelete('cascade').",
            solutionCode: `// database/migrations/xxxx_xx_xx_create_posts_table.php
use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('posts', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->text('content');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('posts');
    }
};`
          },
          {
            label: "b",
            points: 1,
            prompt: "Cấu hình sử dụng Middleware auth để bảo vệ tuyến đường đăng bài, đảm bảo chỉ người dùng đã đăng nhập mới được truy cập.",
            solutionNote: "Gắn ->middleware('auth') trực tiếp lên Route đăng bài hoặc gom vào Route::middleware('auth')->group(...).",
            solutionCode: `// Cách 1: Gắn trực tiếp trên routes/web.php
Route::middleware('auth')->group(function () {
    Route::get('/posts/create', [PostController::class, 'create'])->name('posts.create');
    Route::post('/posts', [PostController::class, 'store'])->name('posts.store');
});

// Cách 2: Gắn trong constructor của PostController
public function __construct()
{
    $this->middleware('auth')->only(['create', 'store']);
}`
          }
        ]
      }
    ]
  },
  {
    id: 2,
    page: 1,
    title: "Xây dựng hệ thống quản lý danh mục sản phẩm cho website thương mại điện tử.",
    tags: ["Route Group", "Blade", "Eloquent ORM", "Custom Middleware"],
    parts: [
      {
        num: 1,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Tạo nhóm Route có tiền tố URL là /admin và truyền dữ liệu danh sách danh mục từ Controller sang View bằng hàm compact().",
            solutionNote: "Dùng Route::prefix('admin')->group(...) và truyền biến $categories sang view bằng compact('categories').",
            solutionCode: `// routes/web.php
use App\\Http\\Controllers\\Admin\\CategoryController;

Route::prefix('admin')->group(function () {
    Route::get('/categories', [CategoryController::class, 'index'])->name('admin.categories.index');
    Route::post('/categories', [CategoryController::class, 'store'])->name('admin.categories.store');
});

// app/Http/Controllers/Admin/CategoryController.php
public function index()
{
    $categories = Category::all();
    return view('admin.categories.index', compact('categories'));
}`
          },
          {
            label: "b",
            points: 1,
            prompt: "Sử dụng cấu trúc vòng lặp @foreach và câu lệnh điều kiện @if trong Blade Template để hiển thị danh sách danh mục, nếu danh sách trống thì hiện thông báo \"Chưa có danh mục\".",
            solutionNote: "Kiểm tra điều kiện rỗng bằng @if($categories->isEmpty()) hoặc @if(count($categories) == 0), nhánh @else lặp bằng @foreach.",
            solutionCode: `{{-- resources/views/admin/categories/index.blade.php --}}
<h2>Danh sách danh mục sản phẩm</h2>

@if ($categories->isEmpty())
    <p>Chưa có danh mục</p>
@else
    <ul>
        @foreach ($categories as $category)
            <li>{{ $category->id }} - {{ $category->name }}</li>
        @endforeach
    </ul>
@endif`
          }
        ]
      },
      {
        num: 2,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Viết đoạn mã sử dụng Eloquent ORM để thêm mới một danh mục sản phẩm vào cơ sở dữ liệu với tên danh mục nhận từ request.",
            solutionNote: "Có thể khởi tạo new Category() rồi gọi save(), hoặc dùng Category::create() (khi Model đã khai báo $fillable).",
            solutionCode: `// Model Category: protected $fillable = ['name'];

public function store(Request $request)
{
    $request->validate([
        'name' => 'required|string|max:255',
    ]);

    // Cách 1: Dùng mass assignment create()
    Category::create([
        'name' => $request->input('name'),
    ]);

    // Cách 2: Khởi tạo đối tượng và gọi save()
    // $category = new Category();
    // $category->name = $request->input('name');
    // $category->save();

    return redirect()->route('admin.categories.index')->with('success', 'Thêm danh mục thành công!');
}`
          },
          {
            label: "b",
            points: 1,
            prompt: "Viết một Custom Middleware kiểm tra xem tài khoản có quyền quản trị (role == 'admin') hay không trước khi cho phép truy cập nhóm route /admin.",
            solutionNote: "Tạo middleware bằng php artisan make:middleware AdminMiddleware, kiểm tra Auth::check() && Auth::user()->role === 'admin', đăng ký alias và áp dụng cho nhóm route /admin.",
            solutionCode: `// app/Http/Middleware/AdminMiddleware.php
namespace App\\Http\\Middleware;

use Closure;
use Illuminate\\Http\\Request;
use Illuminate\\Support\\Facades\\Auth;

class AdminMiddleware
{
    public function handle(Request $request, Closure $next)
    {
        if (!Auth::check() || Auth::user()->role !== 'admin') {
            abort(403, 'Bạn không có quyền truy cập khu vực quản trị.');
        }

        return $next($request);
    }
}

// Đăng ký alias 'admin' trong app/Http/Kernel.php ($routeMiddleware / $middlewareAliases)
// 'admin' => \\App\\Http\\Middleware\\AdminMiddleware::class,

// Áp dụng trong routes/web.php
Route::prefix('admin')->middleware(['auth', 'admin'])->group(function () {
    Route::get('/categories', [CategoryController::class, 'index']);
    Route::post('/categories', [CategoryController::class, 'store']);
});`
          }
        ]
      }
    ]
  },
  {
    id: 3,
    page: 1,
    title: "Xây dựng chức năng đăng ký tài khoản thành viên cho ứng dụng web.",
    tags: ["Form Request", "Validation", "Hash", "Authentication"],
    parts: [
      {
        num: 1,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Định nghĩa Form Request riêng biệt (RegisterRequest) để xử lý kiểm tra dữ liệu đầu vào khi người dùng submit form đăng ký.",
            solutionNote: "Chạy lệnh php artisan make:request RegisterRequest, cho phép authorize() trả về true và type-hint RegisterRequest vào Controller.",
            solutionCode: `// Lệnh tạo Form Request:
// php artisan make:request RegisterRequest

// app/Http/Requests/RegisterRequest.php
namespace App\\Http\\Requests;

use Illuminate\\Foundation\\Http\\FormRequest;

class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name'     => 'required|string|max:255',
            'email'    => 'required|email|unique:users,email',
            'password' => 'required|string|min:6|confirmed',
        ];
    }
}`
          },
          {
            label: "b",
            points: 1,
            prompt: "Viết phương thức rules() trong RegisterRequest yêu cầu email phải đúng định dạng và là duy nhất (unique:users), password tối thiểu 6 ký tự và có xác nhận (confirmed).",
            solutionNote: "Quy tắc confirmed tự động so khớp trường password với trường password_confirmation gửi lên từ form.",
            solutionCode: `public function rules(): array
{
    return [
        'name'     => ['required', 'string', 'max:255'],
        'email'    => ['required', 'string', 'email', 'unique:users,email'],
        'password' => ['required', 'string', 'min:6', 'confirmed'],
    ];
}

public function messages(): array
{
    return [
        'email.email'        => 'Email không đúng định dạng.',
        'email.unique'       => 'Email này đã được sử dụng.',
        'password.min'       => 'Mật khẩu phải có ít nhất 6 ký tự.',
        'password.confirmed' => 'Xác nhận mật khẩu không khớp.',
    ];
}`
          }
        ]
      },
      {
        num: 2,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Viết đoạn mã Eloquent ORM sử dụng hàm Hash::make() để mã hóa mật khẩu và lưu thông tin người dùng mới vào bảng users.",
            solutionNote: "Import Illuminate\\Support\\Facades\\Hash và App\\Models\\User, sau đó gọi User::create() với mật khẩu đã băm bằng Hash::make().",
            solutionCode: `use App\\Http\\Requests\\RegisterRequest;
use App\\Models\\User;
use Illuminate\\Support\\Facades\\Hash;

public function register(RegisterRequest $request)
{
    $user = User::create([
        'name'     => $request->name,
        'email'    => $request->email,
        'password' => Hash::make($request->password),
    ]);

    // Bước tiếp theo: tự động đăng nhập...
}`
          },
          {
            label: "b",
            points: 1,
            prompt: "Cấu hình sử dụng hệ thống xác thực Authentication mặc định để tự động đăng nhập người dùng ngay sau khi đăng ký thành công.",
            solutionNote: "Gọi Auth::login($user) và tái tạo session bằng $request->session()->regenerate() để tránh tấn công session fixation.",
            solutionCode: `use Illuminate\\Support\\Facades\\Auth;

public function register(RegisterRequest $request)
{
    $user = User::create([
        'name'     => $request->name,
        'email'    => $request->email,
        'password' => Hash::make($request->password),
    ]);

    Auth::login($user);
    $request->session()->regenerate();

    return redirect()->route('dashboard')->with('success', 'Đăng ký và đăng nhập thành công!');
}`
          }
        ]
      }
    ]
  },
  {
    id: 4,
    page: 2,
    title: "Xây dựng hệ thống tra cứu và tìm kiếm sản phẩm theo từ khóa.",
    tags: ["Route GET", "Blade old()", "Query Builder", "Gate"],
    parts: [
      {
        num: 1,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Viết Route nhận phương thức GET và phương thức trong Controller tiếp nhận tham số từ khóa tìm kiếm (keyword) thông qua đối tượng Request.",
            solutionNote: "Dùng Route::get('/products/search', ...) và lấy tham số bằng $request->input('keyword') hoặc $request->query('keyword').",
            solutionCode: `// routes/web.php
use App\\Http\\Controllers\\ProductController;

Route::get('/products/search', [ProductController::class, 'search'])->name('products.search');

// app/Http/Controllers/ProductController.php
public function search(Request $request)
{
    $keyword = $request->input('keyword', '');
    $request->flash(); // Lưu input vào session để old('keyword') hoạt động khi reload

    $products = DB::table('products')
        ->where('name', 'like', '%' . $keyword . '%')
        ->paginate(10);

    return view('products.search', compact('products', 'keyword'));
}`
          },
          {
            label: "b",
            points: 1,
            prompt: "Sử dụng phương thức old('keyword') trong Blade Template để giữ lại từ khóa tìm kiếm trên ô input khi trang được load lại.",
            solutionNote: "Gán thuộc tính value=\"{{ old('keyword', request('keyword')) }}\" trên thẻ input trong form tìm kiếm.",
            solutionCode: `{{-- resources/views/products/search.blade.php --}}
<form action="{{ route('products.search') }}" method="GET">
    <input
        type="text"
        name="keyword"
        value="{{ old('keyword', request('keyword')) }}"
        placeholder="Nhập tên sản phẩm cần tìm..."
    >
    <button type="submit">Tìm kiếm</button>
</form>`
          }
        ]
      },
      {
        num: 2,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Sử dụng Query Builder kết hợp mệnh đề where và like để tìm kiếm sản phẩm theo tên có chứa từ khóa, kèm theo phân trang paginate(10).",
            solutionNote: "Dùng DB::table('products')->where('name', 'like', \"%{$keyword}%\")->paginate(10)->withQueryString().",
            solutionCode: `use Illuminate\\Support\\Facades\\DB;

$keyword = $request->input('keyword');

$products = DB::table('products')
    ->where('name', 'like', '%' . $keyword . '%')
    ->orderBy('id', 'desc')
    ->paginate(10)
    ->withQueryString(); // Giữ lại tham số ?keyword=... khi chuyển trang`
          },
          {
            label: "b",
            points: 1,
            prompt: "Áp dụng phân quyền bằng Gate để kiểm tra chỉ người dùng có quyền search-advanced mới được dùng tính năng tìm kiếm nâng cao.",
            solutionNote: "Định nghĩa Gate::define('search-advanced', ...) trong AuthServiceProvider::boot() và kiểm tra trong Controller bằng Gate::allows() hoặc Gate::authorize().",
            solutionCode: `// app/Providers/AuthServiceProvider.php (trong boot())
use Illuminate\\Support\\Facades\\Gate;

Gate::define('search-advanced', function ($user) {
    return $user->can_search_advanced === true || $user->role === 'admin';
});

// Trong ProductController
public function advancedSearch(Request $request)
{
    if (Gate::denies('search-advanced')) {
        abort(403, 'Bạn không có quyền sử dụng tìm kiếm nâng cao.');
    }
    // Hoặc: Gate::authorize('search-advanced');

    // Xử lý tìm kiếm nâng cao...
}`
          }
        ]
      }
    ]
  },
  {
    id: 5,
    page: 2,
    title: "Xây dựng trang chi tiết sản phẩm và quản lý bình luận.",
    tags: ["Route Model Binding", "Blade Layout", "Eager Loading", "Policy"],
    parts: [
      {
        num: 1,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Định nghĩa Route áp dụng cơ chế Route Model Binding để tự động tìm sản phẩm theo ID trên URL.",
            solutionNote: "Đặt tên tham số route {product} trùng với tên biến type-hint Product $product trong phương thức Controller.",
            solutionCode: `// routes/web.php
use App\\Http\\Controllers\\ProductController;

Route::get('/products/{product}', [ProductController::class, 'show'])->name('products.show');

// app/Http/Controllers/ProductController.php
use App\\Models\\Product;

public function show(Product $product)
{
    // Laravel tự động truy vấn Product theo ID; trả 404 nếu không tồn tại
    $product->load('comments');
    return view('products.show', compact('product'));
}`
          },
          {
            label: "b",
            points: 1,
            prompt: "Truyền đối tượng sản phẩm sang View và sử dụng Blade layout kế thừa (@extends, @section, @yield) để hiển thị khung giao diện chung.",
            solutionNote: "Layout cha dùng @yield('content'), view con dùng @extends('layouts.app') và @section('content') ... @endsection.",
            solutionCode: `{{-- resources/views/layouts/app.blade.php --}}
<!DOCTYPE html>
<html lang="vi">
<head>
    <title>@yield('title', 'Cửa hàng')</title>
</head>
<body>
    <main>
        @yield('content')
    </main>
</body>
</html>

{{-- resources/views/products/show.blade.php --}}
@extends('layouts.app')

@section('title', $product->name)

@section('content')
    <h1>{{ $product->name }}</h1>
    <p>Giá: {{ number_format($product->price) }} VNĐ</p>
    <h3>Bình luận</h3>
    @foreach ($product->comments as $comment)
        <p>{{ $comment->content }}</p>
    @endforeach
@endsection`
          }
        ]
      },
      {
        num: 2,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Định nghĩa mối quan hệ One-to-Many giữa Model Product và Model Comment, sau đó dùng Eloquent Eager Loading để lấy sản phẩm kèm danh sách bình luận.",
            solutionNote: "Product hasMany(Comment::class), Comment belongsTo(Product::class), và truy vấn bằng Product::with('comments')->findOrFail($id).",
            solutionCode: `// app/Models/Product.php
class Product extends Model
{
    public function comments()
    {
        return $this->hasMany(Comment::class);
    }
}

// app/Models/Comment.php
class Comment extends Model
{
    public function product()
    {
        return $this->belongsTo(Product::class);
    }
}

// Eager Loading trong Controller (tránh lỗi N+1 query)
$product = Product::with('comments')->findOrFail($id);`
          },
          {
            label: "b",
            points: 1,
            prompt: "Sử dụng Policy để kiểm tra quyền hạn, đảm bảo chỉ chính chủ nhân của bình luận mới được phép thực hiện hành động xóa bình luận đó.",
            solutionNote: "Tạo CommentPolicy với phương thức delete(User $user, Comment $comment) so sánh $user->id === $comment->user_id, đăng ký trong AuthServiceProvider và gọi $this->authorize('delete', $comment).",
            solutionCode: `// app/Policies/CommentPolicy.php
namespace App\\Policies;

use App\\Models\\User;
use App\\Models\\Comment;

class CommentPolicy
{
    public function delete(User $user, Comment $comment): bool
    {
        return $user->id === $comment->user_id;
    }
}

// Đăng ký trong app/Providers/AuthServiceProvider.php
protected $policies = [
    \\App\\Models\\Comment::class => \\App\\Policies\\CommentPolicy::class,
];

// Kiểm tra trong CommentController
public function destroy(Comment $comment)
{
    $this->authorize('delete', $comment);
    $comment->delete();

    return back()->with('success', 'Đã xóa bình luận.');
}`
          }
        ]
      }
    ]
  },
  {
    id: 6,
    page: 2,
    title: "Xây dựng tính năng tải lên hình ảnh đại diện cá nhân (Avatar).",
    tags: ["File Upload", "Validation", "File Storage", "Global Middleware"],
    parts: [
      {
        num: 1,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Thiết kế form HTML hỗ trợ gửi file với thuộc tính enctype=\"multipart/form-data\" và mã bảo vệ @csrf.",
            solutionNote: "Form upload file bắt buộc dùng method=\"POST\", enctype=\"multipart/form-data\" và directive @csrf.",
            solutionCode: `{{-- resources/views/profile/avatar.blade.php --}}
<form action="{{ route('avatar.update') }}" method="POST" enctype="multipart/form-data">
    @csrf
    <label for="avatar">Chọn ảnh đại diện:</label>
    <input type="file" name="avatar" id="avatar" accept="image/png,image/jpeg">

    @error('avatar')
        <div class="error">{{ $message }}</div>
    @enderror

    <button type="submit">Cập nhật Avatar</button>
</form>`
          },
          {
            label: "b",
            points: 1,
            prompt: "Viết đoạn mã Validation trong Controller kiểm tra trường avatar bắt buộc phải là file ảnh (image) và định dạng mimes:jpg,png.",
            solutionNote: "Dùng rule required|image|mimes:jpg,png (có thể kèm max:2048 để giới hạn 2MB).",
            solutionCode: `public function updateAvatar(Request $request)
{
    $request->validate([
        'avatar' => 'required|image|mimes:jpg,png|max:2048',
    ], [
        'avatar.required' => 'Vui lòng chọn file ảnh đại diện.',
        'avatar.image'    => 'Tệp tải lên phải là hình ảnh.',
        'avatar.mimes'    => 'Ảnh đại diện chỉ hỗ trợ định dạng jpg hoặc png.',
    ]);

    // Xử lý lưu file...
}`
          }
        ]
      },
      {
        num: 2,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Sử dụng dịch vụ File Storage của Laravel để lưu trữ file ảnh tải lên vào thư mục công khai (public disk).",
            solutionNote: "Gọi $request->file('avatar')->store('avatars', 'public') hoặc Storage::disk('public')->putFile('avatars', $request->file('avatar')).",
            solutionCode: `use Illuminate\\Support\\Facades\\Storage;

// Lưu file vào storage/app/public/avatars (nhớ chạy: php artisan storage:link)
$path = $request->file('avatar')->store('avatars', 'public');

// Hoặc sử dụng Facade Storage:
// $path = Storage::disk('public')->putFile('avatars', $request->file('avatar'));`
          },
          {
            label: "b",
            points: 1,
            prompt: "Viết đoạn mã Eloquent ORM cập nhật đường dẫn file vào cơ sở dữ liệu và viết một Global Middleware ghi log thời gian request.",
            solutionNote: "Cập nhật cột avatar của user hiện tại qua Eloquent; tạo Middleware dùng Log::info() và đăng ký vào mảng $middleware trong app/Http/Kernel.php.",
            solutionCode: `// 1. Cập nhật đường dẫn avatar vào DB bằng Eloquent
$user = auth()->user();
$user->avatar = $path;
$user->save();

// 2. Global Middleware ghi log thời gian request (app/Http/Middleware/LogRequestTime.php)
namespace App\\Http\\Middleware;

use Closure;
use Illuminate\\Http\\Request;
use Illuminate\\Support\\Facades\\Log;

class LogRequestTime
{
    public function handle(Request $request, Closure $next)
    {
        Log::info('Request received', [
            'url'  => $request->fullUrl(),
            'time' => now()->toDateTimeString(),
        ]);

        return $next($request);
    }
}

// 3. Đăng ký Global Middleware trong app/Http/Kernel.php (thuộc tính $middleware)
protected $middleware = [
    // ... các middleware mặc định
    \\App\\Http\\Middleware\\LogRequestTime::class,
];`
          }
        ]
      }
    ]
  },
  {
    id: 7,
    page: 3,
    title: "Xây dựng hệ thống quản lý đơn hàng (Order) cho khách hàng.",
    tags: ["Resource Controller", "JSON Response", "Query Builder Join", "Sanctum"],
    parts: [
      {
        num: 1,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Khai báo Resource Controller và định nghĩa Route tự động sinh các phương thức CRUD cho quản lý đơn hàng.",
            solutionNote: "Dùng lệnh php artisan make:controller OrderController --resource và đăng ký Route::resource('orders', OrderController::class) (hoặc apiResource cho API).",
            solutionCode: `// Tạo Resource Controller bằng Artisan:
// php artisan make:controller OrderController --resource

// routes/web.php (hoặc routes/api.php dùng Route::apiResource)
use App\\Http\\Controllers\\OrderController;

Route::resource('orders', OrderController::class);
// Tự sinh 7 route CRUD: index, create, store, show, edit, update, destroy`
          },
          {
            label: "b",
            points: 1,
            prompt: "Xây dựng phương thức trả về phản hồi JSON chứa danh sách đơn hàng kèm mã trạng thái HTTP 200 bằng đối tượng Response.",
            solutionNote: "Dùng response()->json([...], 200) trong phương thức index() của OrderController.",
            solutionCode: `public function index()
{
    $orders = Order::all();

    return response()->json([
        'status' => 'success',
        'data'   => $orders,
    ], 200);
}`
          }
        ]
      },
      {
        num: 2,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Sử dụng Query Builder để thực hiện câu lệnh kết bảng (join) giữa bảng orders và bảng users nhằm lấy thông tin tên khách hàng đặt đơn.",
            solutionNote: "Dùng DB::table('orders')->join('users', 'orders.user_id', '=', 'users.id')->select(...)->get().",
            solutionCode: `use Illuminate\\Support\\Facades\\DB;

$orders = DB::table('orders')
    ->join('users', 'orders.user_id', '=', 'users.id')
    ->select('orders.*', 'users.name as customer_name')
    ->get();`
          },
          {
            label: "b",
            points: 1,
            prompt: "Cấu hình bảo mật xác thực API với Laravel Sanctum để bảo vệ các tuyến đường thao tác đơn hàng.",
            solutionNote: "Thêm trait HasApiTokens vào User model và bọc các API route bằng middleware auth:sanctum trong routes/api.php.",
            solutionCode: `// 1. app/Models/User.php
use Laravel\\Sanctum\\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;
}

// 2. routes/api.php
use App\\Http\\Controllers\\OrderController;

Route::middleware('auth:sanctum')->group(function () {
    Route::apiResource('orders', OrderController::class);
});`
          }
        ]
      }
    ]
  },
  {
    id: 8,
    page: 3,
    title: "Xây dựng chức năng đổi mật khẩu cá nhân cho hệ thống.",
    tags: ["Named Route", "Validation", "Mutator / Hash", "Route Middleware"],
    parts: [
      {
        num: 1,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Định nghĩa Named Route (Route có tên) cho trang đổi mật khẩu và sử dụng hàm route() để tạo đường dẫn trên Blade template.",
            solutionNote: "Đặt tên route bằng ->name('password.edit') / ->name('password.update') và gọi {{ route('...') }} trong Blade.",
            solutionCode: `// routes/web.php
use App\\Http\\Controllers\\PasswordController;

Route::get('/password/change', [PasswordController::class, 'edit'])->name('password.edit');
Route::put('/password/change', [PasswordController::class, 'update'])->name('password.update');

{{-- resources/views/password/edit.blade.php --}}
<a href="{{ route('password.edit') }}">Đổi mật khẩu</a>

<form action="{{ route('password.update') }}" method="POST">
    @csrf
    @method('PUT')
    <input type="password" name="current_password" placeholder="Mật khẩu hiện tại">
    <input type="password" name="password" placeholder="Mật khẩu mới">
    <input type="password" name="password_confirmation" placeholder="Xác nhận mật khẩu mới">
    <button type="submit">Cập nhật mật khẩu</button>
</form>`
          },
          {
            label: "b",
            points: 1,
            prompt: "Kiểm tra dữ liệu Request với quy tắc current_password (kiểm tra mật khẩu cũ đúng) và password mới có quy tắc confirmed.",
            solutionNote: "Laravel cung cấp sẵn rule current_password để đối chiếu với mật khẩu hiện tại của user đang đăng nhập.",
            solutionCode: `public function update(Request $request)
{
    $request->validate([
        'current_password' => ['required', 'current_password'],
        'password'         => ['required', 'string', 'min:8', 'confirmed'],
    ], [
        'current_password.current_password' => 'Mật khẩu hiện tại không chính xác.',
        'password.confirmed'                => 'Mật khẩu xác nhận không khớp.',
    ]);

    // Tiếp tục cập nhật mật khẩu...
}`
          }
        ]
      },
      {
        num: 2,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Viết đoạn mã Eloquent ORM kết hợp Mutator / Hash để cập nhật mật khẩu mới vào bảng users.",
            solutionNote: "Định nghĩa Mutator setPasswordAttribute (hoặc Attribute::make) trên User model để tự động Hash::make(), sau đó gọi $user->update(['password' => ...]).",
            solutionCode: `// Cách 1: Định nghĩa Mutator trong app/Models/User.php
use Illuminate\\Support\\Facades\\Hash;

public function setPasswordAttribute($value)
{
    $this->attributes['password'] = Hash::make($value);
}

// Trong PasswordController (khi đã có Mutator):
$user = auth()->user();
$user->update([
    'password' => $request->password,
]);

// Cách 2: Băm trực tiếp bằng Hash::make() nếu không dùng Mutator
// $user->password = Hash::make($request->password);
// $user->save();`
          },
          {
            label: "b",
            points: 1,
            prompt: "Sử dụng Middleware nhóm (Route::middleware) để yêu cầu người dùng phải xác thực và vượt qua bước kiểm tra OTP trước khi đổi mật khẩu.",
            solutionNote: "Truyền mảng middleware ['auth', 'otp.verified'] vào Route::middleware(...)->group(...).",
            solutionCode: `// routes/web.php
Route::middleware(['auth', 'otp.verified'])->group(function () {
    Route::get('/password/change', [PasswordController::class, 'edit'])->name('password.edit');
    Route::put('/password/change', [PasswordController::class, 'update'])->name('password.update');
});

// Middleware kiểm tra OTP (app/Http/Middleware/EnsureOtpVerified.php)
public function handle(Request $request, Closure $next)
{
    if (!$request->session()->get('otp_verified')) {
        return redirect()->route('otp.form')->with('error', 'Vui lòng xác thực OTP trước.');
    }
    return $next($request);
}`
          }
        ]
      }
    ]
  },
  {
    id: 9,
    page: 3,
    title: "Xây dựng trang quản lý danh sách người dùng phân trang và lọc trạng thái.",
    tags: ["Request filled()", "Blade @auth/@guest", "Collections", "Rate Limiting"],
    parts: [
      {
        num: 1,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Viết Controller tiếp nhận request, sử dụng các hàm kiểm tra request như filled() để kiểm tra xem tham số lọc trạng thái có được truyền hay không.",
            solutionNote: "$request->filled('status') trả về true khi tham số tồn tại và không rỗng.",
            solutionCode: `// app/Http/Controllers/UserController.php
public function index(Request $request)
{
    $query = User::query();

    if ($request->filled('status')) {
        $query->where('status', $request->input('status'));
    }

    $users = $query->paginate(10)->withQueryString();
    return view('users.index', compact('users'));
}`
          },
          {
            label: "b",
            points: 1,
            prompt: "Sử dụng directive @auth và @guest trong Blade Template để ẩn hiện nút chức năng quản trị tùy theo trạng thái đăng nhập.",
            solutionNote: "@auth hiển thị nội dung cho người dùng đã đăng nhập; @guest hiển thị cho khách chưa đăng nhập.",
            solutionCode: `{{-- resources/views/users/index.blade.php --}}
@auth
    <div class="admin-actions">
        <a href="{{ route('users.create') }}" class="btn">Thêm người dùng</a>
        <span>Xin chào, {{ auth()->user()->name }}</span>
    </div>
@endauth

@guest
    <div class="guest-notice">
        <a href="{{ route('login') }}">Đăng nhập để sử dụng chức năng quản trị</a>
    </div>
@endguest`
          }
        ]
      },
      {
        num: 2,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Sử dụng Collections để xử lý mảng dữ liệu người dùng sau khi lấy từ DB (lọc ra các tài khoản có trạng thái hoạt động bằng phương thức filter()).",
            solutionNote: "Gọi ->filter(fn ($user) => $user->status === 'active') trên Eloquent/Support Collection.",
            solutionCode: `$users = User::all();

$activeUsers = $users->filter(function ($user) {
    return $user->status === 'active'; // hoặc $user->is_active == 1
})->values(); // values() để đánh lại chỉ số mảng từ 0`
          },
          {
            label: "b",
            points: 1,
            prompt: "Áp dụng cơ chế Rate Limiting Middleware (giới hạn số lần gửi yêu cầu) để chống tấn công quét dữ liệu (scraping).",
            solutionNote: "Sử dụng middleware throttle:maxAttempts,decayMinutes (ví dụ throttle:60,1) hoặc định nghĩa RateLimiter::for() trong RouteServiceProvider.",
            solutionCode: `// Cách 1: Gắn trực tiếp middleware throttle trên Route (tối đa 30 request / 1 phút)
Route::get('/users', [UserController::class, 'index'])
    ->middleware('throttle:30,1')
    ->name('users.index');

// Cách 2: Định nghĩa Rate Limiter tùy chỉnh trong RouteServiceProvider::boot()
use Illuminate\\Cache\\RateLimiting\\Limit;
use Illuminate\\Support\\Facades\\RateLimiter;

RateLimiter::for('users-list', function (Request $request) {
    return Limit::perMinute(30)->by($request->user()?->id ?: $request->ip());
});
// Sau đó gắn ->middleware('throttle:users-list')`
          }
        ]
      }
    ]
  },
  {
    id: 10,
    page: 4,
    title: "Xây dựng tính năng quản lý mã giảm giá (Coupon) cho cửa hàng trực tuyến.",
    tags: ["Route Regex", "Custom Validation Messages", "Migration", "Custom Middleware"],
    parts: [
      {
        num: 1,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Định nghĩa Route có ràng buộc tham số mã giảm giá bằng biểu thức chính quy (whereAlphaNumeric('code')).",
            solutionNote: "Nối ->whereAlphaNumeric('code') (tương đương ->where('code', '[A-Za-z0-9]+')) vào định nghĩa Route.",
            solutionCode: `// routes/web.php
use App\\Http\\Controllers\\CouponController;

Route::get('/coupons/{code}', [CouponController::class, 'show'])
    ->whereAlphaNumeric('code')
    ->name('coupons.show');`
          },
          {
            label: "b",
            points: 1,
            prompt: "Viết Controller trả về thông báo lỗi tùy chỉnh bằng tiếng Việt khi Validation dữ liệu không đạt yêu cầu.",
            solutionNote: "Truyền mảng thông báo tiếng Việt làm tham số thứ 2 trong $request->validate($rules, $messages).",
            solutionCode: `public function store(Request $request)
{
    $validated = $request->validate([
        'code'             => 'required|alpha_num|unique:coupons,code',
        'discount_percent' => 'required|numeric|min:1|max:100',
    ], [
        'code.required'             => 'Vui lòng nhập mã giảm giá.',
        'code.alpha_num'            => 'Mã giảm giá chỉ được chứa chữ cái và chữ số.',
        'code.unique'               => 'Mã giảm giá này đã tồn tại trong hệ thống.',
        'discount_percent.required' => 'Vui lòng nhập phần trăm giảm giá.',
        'discount_percent.numeric'  => 'Phần trăm giảm giá phải là kiểu số.',
        'discount_percent.min'      => 'Mức giảm tối thiểu là 1%.',
        'discount_percent.max'      => 'Mức giảm tối đa là 100%.',
    ]);

    Coupon::create($validated);
    return back()->with('success', 'Tạo mã giảm giá thành công!');
}`
          }
        ]
      },
      {
        num: 2,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Viết lệnh Migration tạo bảng coupons với trường code (chuỗi, duy nhất) và discount_percent (số thực).",
            solutionNote: "Dùng $table->string('code')->unique() và $table->float('discount_percent') (hoặc decimal('discount_percent', 5, 2)), có thể thêm expires_at.",
            solutionCode: `Schema::create('coupons', function (Blueprint $table) {
    $table->id();
    $table->string('code')->unique();
    $table->float('discount_percent'); // hoặc $table->decimal('discount_percent', 5, 2);
    $table->timestamp('expires_at')->nullable();
    $table->timestamps();
});`
          },
          {
            label: "b",
            points: 1,
            prompt: "Đăng ký một Middleware tùy chỉnh kiểm tra xem mã giảm giá đã hết hạn sử dụng hay chưa trước khi áp dụng vào đơn hàng.",
            solutionNote: "Tạo CheckCouponExpired Middleware kiểm tra $coupon->expires_at->isPast(), đăng ký trong Kernel.php và áp dụng lên route áp mã.",
            solutionCode: `// app/Http/Middleware/CheckCouponExpired.php
namespace App\\Http\\Middleware;

use Closure;
use App\\Models\\Coupon;
use Illuminate\\Http\\Request;

class CheckCouponExpired
{
    public function handle(Request $request, Closure $next)
    {
        $code = $request->input('code') ?? $request->route('code');
        $coupon = Coupon::where('code', $code)->first();

        if (!$coupon || ($coupon->expires_at && now()->greaterThan($coupon->expires_at))) {
            return back()->withErrors(['code' => 'Mã giảm giá không tồn tại hoặc đã hết hạn sử dụng.']);
        }

        return $next($request);
    }
}

// Đăng ký trong app/Http/Kernel.php ($routeMiddleware / $middlewareAliases):
// 'coupon.valid' => \\App\\Http\\Middleware\\CheckCouponExpired::class,

// Áp dụng trong routes/web.php:
Route::post('/orders/apply-coupon', [OrderController::class, 'applyCoupon'])
    ->middleware('coupon.valid');`
          }
        ]
      }
    ]
  },
  {
    id: 11,
    page: 4,
    title: "Xây dựng tính năng giỏ hàng và thanh toán trực tuyến.",
    tags: ["Session", "Blade old()", "DB::transaction", "Authentication"],
    parts: [
      {
        num: 1,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Viết Route nhận phương thức POST xử lý thêm sản phẩm vào giỏ hàng và sử dụng session để lưu trữ tạm thời.",
            solutionNote: "Đọc mảng cart từ session()->get('cart', []), cập nhật số lượng và lưu lại bằng session()->put('cart', $cart).",
            solutionCode: `// routes/web.php
Route::post('/cart/add', [CartController::class, 'add'])->name('cart.add');

// app/Http/Controllers/CartController.php
public function add(Request $request)
{
    $productId = $request->input('product_id');
    $quantity  = (int) $request->input('quantity', 1);

    $cart = session()->get('cart', []);

    if (isset($cart[$productId])) {
        $cart[$productId]['quantity'] += $quantity;
    } else {
        $product = Product::findOrFail($productId);
        $cart[$productId] = [
            'name'     => $product->name,
            'price'    => $product->price,
            'quantity' => $quantity,
        ];
    }

    session()->put('cart', $cart);
    return back()->with('success', 'Đã thêm sản phẩm vào giỏ hàng!');
}`
          },
          {
            label: "b",
            points: 1,
            prompt: "Sử dụng hàm old() trong Blade form thanh toán để giữ lại thông tin người nhận khi validate thất bại.",
            solutionNote: "Đặt value=\"{{ old('field_name') }}\" cho từng trường họ tên, số điện thoại, địa chỉ người nhận.",
            solutionCode: `{{-- resources/views/checkout.blade.php --}}
<form action="{{ route('checkout.store') }}" method="POST">
    @csrf
    <input type="text" name="receiver_name" value="{{ old('receiver_name') }}" placeholder="Họ tên người nhận">
    <input type="text" name="phone" value="{{ old('phone') }}" placeholder="Số điện thoại">
    <textarea name="address" placeholder="Địa chỉ giao hàng">{{ old('address') }}</textarea>
    <button type="submit">Đặt hàng & Thanh toán</button>
</form>`
          }
        ]
      },
      {
        num: 2,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Sử dụng cơ chế Database Transactions (DB::transaction) để đảm bảo tính toàn vẹn khi tạo đồng thời hóa đơn và trừ tồn kho sản phẩm.",
            solutionNote: "Bọc thao tác tạo Order, OrderItem và trừ stock trong DB::transaction(function () { ... }). Nếu có lỗi/hết hàng sẽ tự động rollback.",
            solutionCode: `use Illuminate\\Support\\Facades\\DB;

public function checkout(Request $request)
{
    $cart = session()->get('cart', []);

    DB::transaction(function () use ($request, $cart) {
        $order = Order::create([
            'user_id'       => auth()->id(),
            'receiver_name' => $request->receiver_name,
            'address'       => $request->address,
            'total'         => collect($cart)->sum(fn ($item) => $item['price'] * $item['quantity']),
        ]);

        foreach ($cart as $productId => $item) {
            $product = Product::lockForUpdate()->findOrFail($productId);
            if ($product->stock < $item['quantity']) {
                throw new \\Exception('Sản phẩm ' . $product->name . ' không đủ tồn kho.');
            }
            $product->decrement('stock', $item['quantity']);
            $order->items()->create([
                'product_id' => $productId,
                'quantity'   => $item['quantity'],
                'price'      => $item['price'],
            ]);
        }
    });

    session()->forget('cart');
    return redirect()->route('orders.index')->with('success', 'Thanh toán thành công!');
}`
          },
          {
            label: "b",
            points: 1,
            prompt: "Cấu hình bảo vệ tuyến đường thanh toán bắt buộc người dùng phải qua xác thực Authentication.",
            solutionNote: "Gắn middleware auth cho nhóm route thanh toán trong routes/web.php.",
            solutionCode: `// routes/web.php
Route::middleware('auth')->group(function () {
    Route::get('/checkout', [CheckoutController::class, 'index'])->name('checkout.index');
    Route::post('/checkout', [CheckoutController::class, 'checkout'])->name('checkout.store');
});`
          }
        ]
      }
    ]
  },
  {
    id: 12,
    page: 4,
    title: "Xây dựng hệ thống quản lý bài viết phân loại theo thẻ (Tags).",
    tags: ["Route Name Prefix", "Blade Component", "Many-to-Many", "Gate"],
    parts: [
      {
        num: 1,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Định nghĩa Route nhóm có chung tiền tố tên (name prefix) cho các chức năng quản lý bài viết.",
            solutionNote: "Sử dụng Route::name('posts.')->prefix('posts')->group(...) để tự sinh tên route posts.index, posts.create, posts.store...",
            solutionCode: `// routes/web.php
use App\\Http\\Controllers\\PostController;

Route::prefix('posts')->name('posts.')->group(function () {
    Route::get('/', [PostController::class, 'index'])->name('index');          // posts.index
    Route::get('/create', [PostController::class, 'create'])->name('create');  // posts.create
    Route::post('/', [PostController::class, 'store'])->name('store');         // posts.store
    Route::delete('/{post}/tags/{tag}', [PostController::class, 'detachTag'])->name('tags.detach');
});`
          },
          {
            label: "b",
            points: 1,
            prompt: "Sử dụng Blade Component để tái sử dụng giao diện hiển thị hộp thông báo lỗi form.",
            solutionNote: "Tạo component resources/views/components/form-errors.blade.php và gọi lại ở bất kỳ form nào bằng thẻ <x-form-errors />.",
            solutionCode: `{{-- resources/views/components/form-errors.blade.php --}}
@if ($errors->any())
    <div class="alert alert-danger">
        <ul>
            @foreach ($errors->all() as $error)
                <li>{{ $error }}</li>
            @endforeach
        </ul>
    </div>
@endif

{{-- Sử dụng trong view form bất kỳ --}}
<form action="{{ route('posts.store') }}" method="POST">
    @csrf
    <x-form-errors />
    <input type="text" name="title">
    <button type="submit">Lưu bài viết</button>
</form>`
          }
        ]
      },
      {
        num: 2,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Thiết lập quan hệ Many-to-Many giữa Post và Tag thông qua bảng trung gian post_tag trong Eloquent Model.",
            solutionNote: "Khai báo belongsToMany() ở cả hai model Post và Tag chỉ rõ tên bảng trung gian 'post_tag'.",
            solutionCode: `// app/Models/Post.php
class Post extends Model
{
    public function tags()
    {
        return $this->belongsToMany(Tag::class, 'post_tag', 'post_id', 'tag_id');
    }
}

// app/Models/Tag.php
class Tag extends Model
{
    public function posts()
    {
        return $this->belongsToMany(Post::class, 'post_tag', 'tag_id', 'post_id');
    }
}`
          },
          {
            label: "b",
            points: 1,
            prompt: "Viết đoạn mã kiểm tra quyền hạn bằng Gate để xác định người dùng có được phép gỡ thẻ khỏi bài viết hay không.",
            solutionNote: "Định nghĩa Gate 'detach-tag' nhận ($user, Post $post), kiểm tra tác giả hoặc admin, rồi gọi Gate::allows() và $post->tags()->detach($tag->id).",
            solutionCode: `// app/Providers/AuthServiceProvider.php (trong boot())
Gate::define('detach-tag', function (User $user, Post $post) {
    return $user->id === $post->user_id || $user->role === 'admin';
});

// Trong PostController
public function detachTag(Post $post, Tag $tag)
{
    if (!Gate::allows('detach-tag', $post)) {
        abort(403, 'Bạn không có quyền gỡ thẻ khỏi bài viết này.');
    }

    $post->tags()->detach($tag->id);
    return back()->with('success', 'Đã gỡ thẻ thành công!');
}`
          }
        ]
      }
    ]
  },
  {
    id: 13,
    page: 5,
    title: "Xây dựng trang thống kê tổng hợp doanh thu theo tháng.",
    tags: ["View with()", "Blade @php", "Query Builder GroupBy", "Custom Middleware"],
    parts: [
      {
        num: 1,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Viết Route xử lý yêu cầu báo cáo doanh thu và truyền biến tháng, năm từ Controller sang View qua phương thức with().",
            solutionNote: "Dùng view('reports.revenue')->with('month', $month)->with('year', $year) hoặc with([...]).",
            solutionCode: `// routes/web.php
Route::get('/reports/revenue', [ReportController::class, 'monthlyRevenue'])->name('reports.revenue');

// app/Http/Controllers/ReportController.php
public function monthlyRevenue(Request $request)
{
    $month = $request->input('month', now()->month);
    $year  = $request->input('year', now()->year);

    $revenues = DB::table('orders')
        ->selectRaw('MONTH(created_at) as month, SUM(total_amount) as total_revenue')
        ->whereYear('created_at', $year)
        ->groupByRaw('MONTH(created_at)')
        ->get();

    return view('reports.revenue')
        ->with('month', $month)
        ->with('year', $year)
        ->with('revenues', $revenues);
}`
          },
          {
            label: "b",
            points: 1,
            prompt: "Sử dụng chỉ thị @php trong Blade Template để tính toán nhanh tổng phụ trước khi hiển thị ra giao diện.",
            solutionNote: "Dùng cặp thẻ @php ... @endphp để khai báo và cộng dồn biến $subtotal trong vòng lặp.",
            solutionCode: `{{-- resources/views/reports/revenue.blade.php --}}
<h2>Báo cáo doanh thu năm {{ $year }} (Tháng chọn: {{ $month }})</h2>

@php
    $subtotal = 0;
@endphp

@foreach ($revenues as $row)
    @php
        $subtotal += $row->total_revenue;
    @endphp
    <p>Tháng {{ $row->month }}: {{ number_format($row->total_revenue) }} VNĐ</p>
@endforeach

<strong>Tổng doanh thu cộng dồn: {{ number_format($subtotal) }} VNĐ</strong>`
          }
        ]
      },
      {
        num: 2,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Sử dụng Query Builder kết hợp các hàm tổng hợp như sum và mệnh đề groupBy để tính doanh thu theo từng tháng.",
            solutionNote: "Dùng DB::raw('SUM(total_amount) as revenue') cùng groupBy(DB::raw('MONTH(created_at)')).",
            solutionCode: `use Illuminate\\Support\\Facades\\DB;

$monthlyRevenues = DB::table('orders')
    ->select(
        DB::raw('MONTH(created_at) as month'),
        DB::raw('SUM(total_amount) as total_revenue')
    )
    ->whereYear('created_at', $year)
    ->groupBy(DB::raw('MONTH(created_at)'))
    ->orderBy('month', 'asc')
    ->get();`
          },
          {
            label: "b",
            points: 1,
            prompt: "Viết Custom Middleware kiểm tra xem tài khoản có phải là kế toán hoặc quản trị viên mới được xem trang thống kê doanh thu.",
            solutionNote: "Kiểm tra in_array(Auth::user()->role, ['accountant', 'admin']) trong phương thức handle() của Middleware.",
            solutionCode: `// app/Http/Middleware/FinanceAccessMiddleware.php
namespace App\\Http\\Middleware;

use Closure;
use Illuminate\\Http\\Request;
use Illuminate\\Support\\Facades\\Auth;

class FinanceAccessMiddleware
{
    public function handle(Request $request, Closure $next)
    {
        if (!Auth::check() || !in_array(Auth::user()->role, ['accountant', 'admin'])) {
            abort(403, 'Chỉ kế toán hoặc quản trị viên mới được xem thống kê doanh thu.');
        }

        return $next($request);
    }
}

// Áp dụng cho Route sau khi đăng ký alias 'finance' trong Kernel.php:
Route::get('/reports/revenue', [ReportController::class, 'monthlyRevenue'])
    ->middleware(['auth', 'finance']);`
          }
        ]
      }
    ]
  },
  {
    id: 14,
    page: 5,
    title: "Xây dựng hệ thống quản lý thông tin cá nhân và hồ sơ thành viên (Profile).",
    tags: ["Optional Parameter", "404 Response", "One-to-One", "Policy"],
    parts: [
      {
        num: 1,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Định nghĩa Route nhận tham số tùy chọn (Optional Parameter) cho tên người dùng trên URL.",
            solutionNote: "Thêm dấu ? sau tên tham số {username?} và gán giá trị mặc định $username = null trong Controller.",
            solutionCode: `// routes/web.php
use App\\Http\\Controllers\\ProfileController;

Route::get('/profile/{username?}', [ProfileController::class, 'show'])->name('profile.show');`
          },
          {
            label: "b",
            points: 1,
            prompt: "Viết phương thức xử lý trong Controller kiểm tra nếu không tìm thấy user thì tự động trả về trang lỗi 404.",
            solutionNote: "Nếu $username có giá trị thì truy vấn theo username và dùng abort(404) hoặc firstOrFail() nếu không thấy.",
            solutionCode: `// app/Http/Controllers/ProfileController.php
public function show($username = null)
{
    $user = $username
        ? User::with('profile')->where('username', $username)->first()
        : auth()->user()?->load('profile');

    if (!$user) {
        abort(404, 'Không tìm thấy thành viên này.');
    }

    return view('profile.show', compact('user'));
}`
          }
        ]
      },
      {
        num: 2,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Thiết lập quan hệ One-to-One giữa User và Profile trong Eloquent Model và thực hiện truy vấn lấy kèm profile.",
            solutionNote: "User dùng hasOne(Profile::class), Profile dùng belongsTo(User::class), truy vấn kèm bằng User::with('profile')->findOrFail($id).",
            solutionCode: `// app/Models/User.php
class User extends Authenticatable
{
    public function profile()
    {
        return $this->hasOne(Profile::class);
    }
}

// app/Models/Profile.php
class Profile extends Model
{
    public function user()
    {
        return $this->belongsTo(User::class);
    }
}

// Truy vấn User kèm Profile bằng Eager Loading
$user = User::with('profile')->findOrFail($id);`
          },
          {
            label: "b",
            points: 1,
            prompt: "Áp dụng Policy để chỉ định người dùng chỉ được quyền cập nhật hồ sơ chính của họ.",
            solutionNote: "Tạo ProfilePolicy với phương thức update(User $user, Profile $profile) trả về $user->id === $profile->user_id và gọi $this->authorize('update', $profile).",
            solutionCode: `// app/Policies/ProfilePolicy.php
namespace App\\Policies;

use App\\Models\\User;
use App\\Models\\Profile;

class ProfilePolicy
{
    public function update(User $user, Profile $profile): bool
    {
        return $user->id === $profile->user_id;
    }
}

// Trong ProfileController
public function update(Request $request, Profile $profile)
{
    $this->authorize('update', $profile);

    $profile->update($request->only(['bio', 'phone', 'address']));
    return back()->with('success', 'Cập nhật hồ sơ thành công!');
}`
          }
        ]
      }
    ]
  },
  {
    id: 15,
    page: 5,
    title: "Xây dựng chức năng quản lý bình luận vi phạm và kiểm duyệt nội dung.",
    tags: ["Route DELETE", "CSRF", "request()->is()", "Soft Deletes"],
    parts: [
      {
        num: 1,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Viết Route nhận phương thức DELETE để xóa bình luận và cấu hình bảo vệ chống tấn công CSRF Token trong form HTML.",
            solutionNote: "Khai báo Route::delete(...) và trong form HTML dùng method=\"POST\" kết hợp @csrf và @method('DELETE').",
            solutionCode: `// routes/web.php
Route::delete('/admin/comments/{comment}', [CommentController::class, 'destroy'])
    ->name('admin.comments.destroy');

{{-- Form xóa trong Blade template --}}
<form action="{{ route('admin.comments.destroy', $comment->id) }}" method="POST">
    @csrf
    @method('DELETE')
    <button type="submit">Xóa bình luận</button>
</form>`
          },
          {
            label: "b",
            points: 1,
            prompt: "Sử dụng hàm request()->is() trong Controller để kiểm tra xem đường dẫn hiện tại có thuộc trang quản trị bình luận hay không.",
            solutionNote: "request()->is('admin/comments*') trả về true nếu URL bắt đầu bằng admin/comments.",
            solutionCode: `public function index()
{
    $isAdminCommentsPage = request()->is('admin/comments*');

    if ($isAdminCommentsPage) {
        $comments = Comment::withTrashed()->latest()->paginate(15);
    } else {
        $comments = Comment::latest()->paginate(15);
    }

    return view('comments.index', compact('comments', 'isAdminCommentsPage'));
}`
          }
        ]
      },
      {
        num: 2,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Sử dụng tính năng Soft Deletes trong Eloquent Model để thực hiện xóa mềm bình luận vi phạm thay vì xóa vĩnh viễn khỏi DB.",
            solutionNote: "Thêm cột $table->softDeletes() trong migration, use SoftDeletes trong Model Comment, khi gọi $comment->delete() chỉ cập nhật deleted_at.",
            solutionCode: `// 1. Migration thêm cột deleted_at
Schema::table('comments', function (Blueprint $table) {
    $table->softDeletes();
});

// 2. app/Models/Comment.php
use Illuminate\\Database\\Eloquent\\Model;
use Illuminate\\Database\\Eloquent\\SoftDeletes;

class Comment extends Model
{
    use SoftDeletes;
}

// 3. Xóa mềm trong Controller
public function destroy(Comment $comment)
{
    $comment->delete(); // Gán timestamp cho deleted_at, không xóa khỏi DB
    return back()->with('success', 'Đã chuyển bình luận vi phạm vào thùng rác.');
}`
          },
          {
            label: "b",
            points: 1,
            prompt: "Cấu hình sử dụng Middleware auth kết hợp kiểm tra phân quyền quản trị viên cho tuyến đường duyệt bài.",
            solutionNote: "Kết hợp middleware auth với custom middleware admin hoặc Gate can:moderate-comments trên tuyến đường duyệt bài.",
            solutionCode: `// routes/web.php
Route::middleware(['auth', 'admin'])->prefix('admin')->group(function () {
    Route::patch('/comments/{comment}/approve', [CommentController::class, 'approve'])
        ->name('admin.comments.approve');
    Route::delete('/comments/{comment}', [CommentController::class, 'destroy'])
        ->name('admin.comments.destroy');
});

// Hoặc kết hợp middleware auth + Gate:
// Route::patch('/comments/{comment}/approve', ...)->middleware(['auth', 'can:approve-content']);`
          }
        ]
      }
    ]
  },
  {
    id: 16,
    page: 6,
    title: "Xây dựng hệ thống quản lý khóa học trực tuyến (Course).",
    tags: ["Route Group", "Validation", "Query Builder Insert", "Collections"],
    parts: [
      {
        num: 1,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Định nghĩa Route nhóm áp dụng tiền tố URL /courses và gắn Controller xử lý.",
            solutionNote: "Dùng Route::prefix('courses')->controller(CourseController::class)->group(...) (Laravel 9+) hoặc khai báo [CourseController::class, 'method'] trong group.",
            solutionCode: `// routes/web.php
use App\\Http\\Controllers\\CourseController;

Route::prefix('courses')->controller(CourseController::class)->group(function () {
    Route::get('/', 'index')->name('courses.index');
    Route::post('/', 'store')->name('courses.store');
    Route::get('/{id}', 'show')->name('courses.show');
});`
          },
          {
            label: "b",
            points: 1,
            prompt: "Viết Validation kiểm tra trường price là số dương và trường title là duy nhất trong bảng courses.",
            solutionNote: "Dùng rule numeric|gt:0 cho price (số thực sự lớn hơn 0) và unique:courses,title cho title.",
            solutionCode: `$validated = $request->validate([
    'title' => 'required|string|max:255|unique:courses,title',
    'price' => 'required|numeric|gt:0',
], [
    'title.unique' => 'Tên khóa học đã tồn tại.',
    'price.gt'     => 'Giá khóa học phải là số dương lớn hơn 0.',
]);`
          }
        ]
      },
      {
        num: 2,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Viết câu lệnh Query Builder thực hiện thêm mới một khóa học vào cơ sở dữ liệu.",
            solutionNote: "Sử dụng DB::table('courses')->insert([...]) kèm created_at và updated_at.",
            solutionCode: `use Illuminate\\Support\\Facades\\DB;

DB::table('courses')->insert([
    'title'       => $validated['title'],
    'price'       => $validated['price'],
    'status'      => $request->input('status', 'paid'),
    'description' => $request->input('description'),
    'created_at'  => now(),
    'updated_at'  => now(),
]);`
          },
          {
            label: "b",
            points: 1,
            prompt: "Sử dụng Collections để lọc danh sách các khóa học có trạng thái free từ tập dữ liệu vừa truy vấn.",
            solutionNote: "Query Builder get() trả về một Collection; dùng where('status', 'free') hoặc filter() để lọc.",
            solutionCode: `$courses = DB::table('courses')->get();

// Cách 1: Dùng filter()
$freeCourses = $courses->filter(function ($course) {
    return $course->status === 'free';
})->values();

// Cách 2: Dùng where() của Collection
// $freeCourses = $courses->where('status', 'free')->values();`
          }
        ]
      }
    ]
  },
  {
    id: 17,
    page: 6,
    title: "Xây dựng hệ thống quản lý sự kiện (Event) và đăng ký tham gia.",
    tags: ["Redirect Flash", "Blade @foreach", "Local Scope", "Authentication"],
    parts: [
      {
        num: 1,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Tạo Route nhận yêu cầu đăng ký sự kiện qua phương thức POST và trả về Response chuyển hướng kèm flash message thông báo thành công.",
            solutionNote: "Dùng Route::post(...) và trả về redirect()->route(...)->with('success', '...') để lưu flash message vào session cho request kế tiếp.",
            solutionCode: `// routes/web.php
Route::post('/events/{event}/register', [EventController::class, 'register'])
    ->name('events.register');

// app/Http/Controllers/EventController.php
public function register(Request $request, Event $event)
{
    $event->registrations()->create([
        'user_id' => auth()->id(),
    ]);

    return redirect()
        ->route('events.show', $event->id)
        ->with('success', 'Đăng ký tham gia sự kiện thành công!');
}`
          },
          {
            label: "b",
            points: 1,
            prompt: "Sử dụng directive @foreach kết hợp kiểm tra nếu danh sách người đăng ký trống thì hiển thị dòng chữ \"Chưa có lượt đăng ký nào\".",
            solutionNote: "Kiểm tra bằng @if($registrations->isEmpty()) ... @else @foreach ... @endforeach @endif (hoặc dùng @forelse ... @empty ... @endforelse).",
            solutionCode: `{{-- Cách 1: Dùng @if kết hợp @foreach --}}
@if ($registrations->isEmpty())
    <p>Chưa có lượt đăng ký nào</p>
@else
    <ul>
        @foreach ($registrations as $reg)
            <li>{{ $reg->user->name }} - {{ $reg->created_at->format('d/m/Y') }}</li>
        @endforeach
    </ul>
@endif

{{-- Cách 2: Dùng @forelse ngắn gọn tương đương --}}
@forelse ($registrations as $reg)
    <p>{{ $reg->user->name }}</p>
@empty
    <p>Chưa có lượt đăng ký nào</p>
@endforelse`
          }
        ]
      },
      {
        num: 2,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Sử dụng Eloquent Scopes (Local Scope) trong Model Event để lọc các sự kiện đang diễn ra (status = 1).",
            solutionNote: "Đặt tên phương thức với tiền tố scope (scopeOngoing) trong Model Event và gọi lại bằng Event::ongoing()->get().",
            solutionCode: `// app/Models/Event.php
namespace App\\Models;

use Illuminate\\Database\\Eloquent\\Model;

class Event extends Model
{
    public function scopeOngoing($query)
    {
        return $query->where('status', 1);
    }
}

// Sử dụng Local Scope trong Controller:
$ongoingEvents = Event::ongoing()->latest()->get();`
          },
          {
            label: "b",
            points: 1,
            prompt: "Cấu hình bảo mật xác thực Authentication cho tính năng đăng ký tham gia sự kiện.",
            solutionNote: "Gắn middleware auth lên route đăng ký sự kiện (hoặc trong constructor của EventController).",
            solutionCode: `// routes/web.php
Route::post('/events/{event}/register', [EventController::class, 'register'])
    ->middleware('auth')
    ->name('events.register');`
          }
        ]
      }
    ]
  },
  {
    id: 18,
    page: 6,
    title: "Xây dựng chức năng liên hệ trực tuyến qua form cho khách hàng.",
    tags: ["Form Request", "Blade old()", "Query Builder", "Global Middleware"],
    parts: [
      {
        num: 1,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Viết Route nhận dữ liệu form liên hệ và xây dựng Form Request riêng để validate thông tin email và nội dung tin nhắn.",
            solutionNote: "Tạo ContactRequest (php artisan make:request ContactRequest), khai báo rules() cho email và message, gắn vào ContactController@store.",
            solutionCode: `// routes/web.php
Route::post('/contact', [ContactController::class, 'store'])->name('contact.store');

// app/Http/Requests/ContactRequest.php
namespace App\\Http\\Requests;

use Illuminate\\Foundation\\Http\\FormRequest;

class ContactRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'email'   => 'required|email|max:255',
            'message' => 'required|string|min:10',
        ];
    }
}`
          },
          {
            label: "b",
            points: 1,
            prompt: "Sử dụng hàm old() trong Blade template để giữ nguyên nội dung tin nhắn của người dùng khi gặp lỗi validation.",
            solutionNote: "Đặt {{ old('message') }} vào giữa cặp thẻ <textarea>...</textarea> và value=\"{{ old('email') }}\" ở thẻ input.",
            solutionCode: `{{-- resources/views/contact.blade.php --}}
<form action="{{ route('contact.store') }}" method="POST">
    @csrf
    <input type="email" name="email" value="{{ old('email') }}" placeholder="Email của bạn">
    @error('email') <small>{{ $message }}</small> @enderror

    <textarea name="message" placeholder="Nội dung tin nhắn">{{ old('message') }}</textarea>
    @error('message') <small>{{ $message }}</small> @enderror

    <button type="submit">Gửi liên hệ</button>
</form>`
          }
        ]
      },
      {
        num: 2,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Sử dụng Query Builder để lưu thông tin liên hệ vào bảng contacts.",
            solutionNote: "Sử dụng DB::table('contacts')->insert([...]) với dữ liệu đã được validate từ ContactRequest.",
            solutionCode: `use Illuminate\\Support\\Facades\\DB;
use App\\Http\\Requests\\ContactRequest;

public function store(ContactRequest $request)
{
    DB::table('contacts')->insert([
        'email'      => $request->email,
        'message'    => $request->message,
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    return back()->with('success', 'Cảm ơn bạn đã gửi liên hệ!');
}`
          },
          {
            label: "b",
            points: 1,
            prompt: "Đăng ký một Global Middleware ghi nhận log IP của mọi request gửi đến hệ thống liên hệ.",
            solutionNote: "Lấy IP bằng $request->ip(), ghi qua Log::info(), sau đó đăng ký vào mảng $middleware trong app/Http/Kernel.php.",
            solutionCode: `// app/Http/Middleware/LogClientIp.php
namespace App\\Http\\Middleware;

use Closure;
use Illuminate\\Http\\Request;
use Illuminate\\Support\\Facades\\Log;

class LogClientIp
{
    public function handle(Request $request, Closure $next)
    {
        Log::info('Client request IP', [
            'ip'  => $request->ip(),
            'url' => $request->fullUrl(),
        ]);

        return $next($request);
    }
}

// Đăng ký Global Middleware trong app/Http/Kernel.php
protected $middleware = [
    // ...
    \\App\\Http\\Middleware\\LogClientIp::class,
];`
          }
        ]
      }
    ]
  },
  {
    id: 19,
    page: 7,
    title: "Xây dựng hệ thống quản lý kho hàng và cập nhật số lượng tồn kho.",
    tags: ["Route PUT/PATCH", "Validation", "Eloquent Update", "Policy"],
    parts: [
      {
        num: 1,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Định nghĩa Route nhận phương thức PUT/PATCH để cập nhật số lượng sản phẩm trong kho thông qua Controller.",
            solutionNote: "Có thể dùng Route::match(['put', 'patch'], ...) hoặc Route::patch() trỏ tới InventoryController@updateStock.",
            solutionCode: `// routes/web.php
use App\\Http\\Controllers\\InventoryController;

Route::match(['put', 'patch'], '/inventory/{id}/stock', [InventoryController::class, 'updateStock'])
    ->name('inventory.updateStock');`
          },
          {
            label: "b",
            points: 1,
            prompt: "Viết Validation kiểm tra số lượng tồn kho mới phải là số nguyên lớn hơn hoặc bằng 0.",
            solutionNote: "Sử dụng quy tắc required|integer|min:0 cho trường stock.",
            solutionCode: `$validated = $request->validate([
    'stock' => 'required|integer|min:0',
], [
    'stock.required' => 'Vui lòng nhập số lượng tồn kho.',
    'stock.integer'  => 'Số lượng tồn kho phải là số nguyên.',
    'stock.min'      => 'Số lượng tồn kho phải lớn hơn hoặc bằng 0.',
]);`
          }
        ]
      },
      {
        num: 2,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Sử dụng Eloquent ORM để tìm kiếm sản phẩm theo ID, cập nhật số lượng tồn kho và lưu vào cơ sở dữ liệu.",
            solutionNote: "Dùng Product::findOrFail($id), gán thuộc tính stock mới và gọi $product->save().",
            solutionCode: `public function updateStock(Request $request, $id)
{
    $validated = $request->validate([
        'stock' => 'required|integer|min:0',
    ]);

    $product = Product::findOrFail($id);
    $this->authorize('updateStock', $product);

    $product->stock = $validated['stock'];
    $product->save();

    return back()->with('success', 'Đã cập nhật tồn kho thành công!');
}`
          },
          {
            label: "b",
            points: 1,
            prompt: "Sử dụng Policy để phân quyền chỉ cho phép nhân viên kho (warehouse) hoặc quản trị viên thực hiện cập nhật.",
            solutionNote: "Khai báo phương thức updateStock(User $user) trong ProductPolicy kiểm tra in_array($user->role, ['warehouse', 'admin']).",
            solutionCode: `// app/Policies/ProductPolicy.php
namespace App\\Policies;

use App\\Models\\User;
use App\\Models\\Product;

class ProductPolicy
{
    public function updateStock(User $user, Product $product): bool
    {
        return in_array($user->role, ['warehouse', 'admin']);
    }
}

// Đăng ký trong AuthServiceProvider:
// Product::class => ProductPolicy::class`
          }
        ]
      }
    ]
  },
  {
    id: 20,
    page: 7,
    title: "Xây dựng trang thông tin cá nhân và cập nhật ảnh bìa tài khoản.",
    tags: ["View compact()", "Blade @if", "File Storage Delete", "Middleware auth"],
    parts: [
      {
        num: 1,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Khai báo Route trả về view trang cá nhân và truyền dữ liệu user từ Controller bằng hàm compact().",
            solutionNote: "Lấy user hiện tại bằng auth()->user() và trả về view('profile.index', compact('user')).",
            solutionCode: `// routes/web.php
Route::get('/profile', [ProfileController::class, 'index'])
    ->middleware('auth')
    ->name('profile.index');

// app/Http/Controllers/ProfileController.php
public function index()
{
    $user = auth()->user();
    return view('profile.index', compact('user'));
}`
          },
          {
            label: "b",
            points: 1,
            prompt: "Sử dụng cấu trúc điều kiện @if trong Blade để kiểm tra nếu người dùng đã có ảnh bìa thì hiển thị, ngược lại hiển thị ảnh mặc định.",
            solutionNote: "Dùng @if ($user->cover_image) hiển thị asset('storage/' . $user->cover_image), ngược lại ở @else hiển thị asset('images/default-cover.jpg').",
            solutionCode: `{{-- resources/views/profile/index.blade.php --}}
<div class="cover-wrapper">
    @if ($user->cover_image)
        <img src="{{ asset('storage/' . $user->cover_image) }}" alt="Ảnh bìa của {{ $user->name }}">
    @else
        <img src="{{ asset('images/default-cover.jpg') }}" alt="Ảnh bìa mặc định">
    @endif
</div>`
          }
        ]
      },
      {
        num: 2,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Sử dụng dịch vụ File Storage để xóa file ảnh bìa cũ trên đĩa lưu trữ trước khi lưu file ảnh bìa mới lên.",
            solutionNote: "Kiểm tra Storage::disk('public')->exists($user->cover_image), xóa bằng delete(), rồi lưu file mới bằng store('covers', 'public').",
            solutionCode: `use Illuminate\\Support\\Facades\\Storage;

public function updateCover(Request $request)
{
    $request->validate([
        'cover_image' => 'required|image|mimes:jpg,jpeg,png|max:4096',
    ]);

    $user = auth()->user();

    // Xóa file ảnh bìa cũ nếu tồn tại trên public disk
    if ($user->cover_image && Storage::disk('public')->exists($user->cover_image)) {
        Storage::disk('public')->delete($user->cover_image);
    }

    // Lưu ảnh bìa mới và cập nhật DB
    $newPath = $request->file('cover_image')->store('covers', 'public');
    $user->update(['cover_image' => $newPath]);

    return back()->with('success', 'Cập nhật ảnh bìa thành công!');
}`
          },
          {
            label: "b",
            points: 1,
            prompt: "Cấu hình bảo vệ tuyến đường cập nhật thông tin cá nhân bằng Middleware auth.",
            solutionNote: "Bọc các route xem và cập nhật thông tin cá nhân trong Route::middleware('auth')->group(...).",
            solutionCode: `// routes/web.php
Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'index'])->name('profile.index');
    Route::post('/profile/cover', [ProfileController::class, 'updateCover'])->name('profile.cover');
    Route::put('/profile/update', [ProfileController::class, 'update'])->name('profile.update');
});`
          }
        ]
      }
    ]
  },
  {
    id: 21,
    page: 7,
    title: "Xây dựng hệ thống quản lý danh mục sách và tra cứu theo thể loại.",
    tags: ["Route whereNumber()", "Blade @foreach", "Query Builder Join", "Collections sortBy()"],
    parts: [
      {
        num: 1,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Định nghĩa Route nhận tham số thể loại sách trên URL và ràng buộc kiểu số bằng whereNumber('genre_id').",
            solutionNote: "Nối ->whereNumber('genre_id') vào Route GET để đảm bảo genre_id chỉ nhận các chữ số.",
            solutionCode: `// routes/web.php
use App\\Http\\Controllers\\BookController;

Route::get('/genres/{genre_id}/books', [BookController::class, 'byGenre'])
    ->whereNumber('genre_id')
    ->name('books.byGenre');`
          },
          {
            label: "b",
            points: 1,
            prompt: "Truyền dữ liệu danh sách sách sang View và sử dụng Blade template để lặp danh sách qua directive @foreach.",
            solutionNote: "Trả về view('books.index', compact('books')) và dùng @foreach ($books as $book) để hiển thị thông tin từng cuốn sách.",
            solutionCode: `{{-- resources/views/books/index.blade.php --}}
<h2>Danh sách sách theo thể loại</h2>
<table>
    <thead>
        <tr>
            <th>STT</th>
            <th>Tên sách</th>
            <th>Thể loại</th>
        </tr>
    </thead>
    <tbody>
        @foreach ($books as $index => $book)
            <tr>
                <td>{{ $index + 1 }}</td>
                <td>{{ $book->title }}</td>
                <td>{{ $book->genre_name }}</td>
            </tr>
        @endforeach
    </tbody>
</table>`
          }
        ]
      },
      {
        num: 2,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Viết câu lệnh Query Builder thực hiện truy vấn kết bảng (join) giữa bảng books và genres để lọc sách theo thể loại.",
            solutionNote: "Dùng DB::table('books')->join('genres', 'books.genre_id', '=', 'genres.id')->where('books.genre_id', $genre_id)->get().",
            solutionCode: `use Illuminate\\Support\\Facades\\DB;

$books = DB::table('books')
    ->join('genres', 'books.genre_id', '=', 'genres.id')
    ->where('books.genre_id', $genre_id)
    ->select('books.*', 'genres.name as genre_name')
    ->get();`
          },
          {
            label: "b",
            points: 1,
            prompt: "Sử dụng Collections để sắp xếp mảng kết quả sách theo tên tăng dần bằng phương thức sortBy().",
            solutionNote: "Gọi $books->sortBy('title')->values() để sắp xếp theo trường title tăng dần và chuẩn hóa chỉ số mảng.",
            solutionCode: `public function byGenre($genre_id)
{
    $books = DB::table('books')
        ->join('genres', 'books.genre_id', '=', 'genres.id')
        ->where('books.genre_id', $genre_id)
        ->select('books.*', 'genres.name as genre_name')
        ->get();

    // Sắp xếp tăng dần theo tên sách bằng Collection::sortBy()
    $books = $books->sortBy('title')->values();

    return view('books.index', compact('books'));
}`
          }
        ]
      }
    ]
  },
  {
    id: 22,
    page: 8,
    title: "Xây dựng chức năng quản lý bình chọn sản phẩm (Ratings).",
    tags: ["Route POST & CSRF", "Validation", "Eloquent ORM", "Middleware auth"],
    parts: [
      {
        num: 1,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Viết Route nhận phương thức POST gửi đánh giá sao (từ 1 đến 5) cho sản phẩm và thiết lập bảo vệ CSRF.",
            solutionNote: "Khai báo Route::post('/products/{product}/ratings', ...) và chèn @csrf vào form HTML.",
            solutionCode: `// routes/web.php
Route::post('/products/{product}/ratings', [RatingController::class, 'store'])
    ->middleware('auth')
    ->name('products.ratings.store');

{{-- Form gửi đánh giá trong Blade --}}
<form action="{{ route('products.ratings.store', $product->id) }}" method="POST">
    @csrf
    <label for="rating">Đánh giá (1 - 5 sao):</label>
    <input type="number" name="rating" id="rating" min="1" max="5" required>
    <button type="submit">Gửi đánh giá</button>
</form>`
          },
          {
            label: "b",
            points: 1,
            prompt: "Viết Validation kiểm tra điểm đánh giá rating bắt buộc phải là số nguyên nằm trong khoảng từ 1 đến 5.",
            solutionNote: "Dùng rule required|integer|between:1,5 (hoặc required|integer|min:1|max:5).",
            solutionCode: `$validated = $request->validate([
    'rating' => 'required|integer|between:1,5',
], [
    'rating.required' => 'Vui lòng chọn số sao đánh giá.',
    'rating.integer'  => 'Điểm đánh giá phải là số nguyên.',
    'rating.between'  => 'Điểm đánh giá phải nằm trong khoảng từ 1 đến 5.',
]);`
          }
        ]
      },
      {
        num: 2,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Sử dụng Eloquent ORM để thêm mới một bản ghi đánh giá vào bảng ratings gắn với user đang đăng nhập.",
            solutionNote: "Dùng Rating::create() với user_id lấy từ auth()->id() và product_id từ route.",
            solutionCode: `use App\\Models\\Rating;
use App\\Models\\Product;

public function store(Request $request, Product $product)
{
    $validated = $request->validate([
        'rating' => 'required|integer|between:1,5',
    ]);

    Rating::create([
        'user_id'    => auth()->id(),
        'product_id' => $product->id,
        'rating'     => $validated['rating'],
    ]);

    return back()->with('success', 'Cảm ơn bạn đã đánh giá sản phẩm!');
}`
          },
          {
            label: "b",
            points: 1,
            prompt: "Cấu hình Middleware auth để yêu cầu người dùng phải đăng nhập mới được gửi đánh giá sản phẩm.",
            solutionNote: "Gắn ->middleware('auth') trên Route POST gửi đánh giá hoặc gọi $this->middleware('auth') trong RatingController::__construct().",
            solutionCode: `// Cách 1: Gắn tại routes/web.php
Route::post('/products/{product}/ratings', [RatingController::class, 'store'])
    ->middleware('auth')
    ->name('products.ratings.store');

// Cách 2: Gắn trong constructor của RatingController
public function __construct()
{
    $this->middleware('auth');
}`
          }
        ]
      }
    ]
  },
  {
    id: 23,
    page: 8,
    title: "Xây dựng hệ thống quản lý tin tuyển dụng và ứng tuyển việc làm.",
    tags: ["Route Group", "Blade Layout", "Eloquent withCount()", "Custom Middleware"],
    parts: [
      {
        num: 1,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Định nghĩa Route nhóm áp dụng tiền tố URL /jobs và gọi đến JobController.",
            solutionNote: "Dùng Route::prefix('jobs')->controller(JobController::class)->group(...).",
            solutionCode: `// routes/web.php
use App\\Http\\Controllers\\JobController;

Route::prefix('jobs')->name('jobs.')->group(function () {
    Route::get('/', [JobController::class, 'index'])->name('index');
    Route::get('/create', [JobController::class, 'create'])->middleware(['auth', 'employer'])->name('create');
    Route::post('/', [JobController::class, 'store'])->middleware(['auth', 'employer'])->name('store');
});`
          },
          {
            label: "b",
            points: 1,
            prompt: "Sử dụng Blade Template với khung layout kế thừa (@extends và @section) để xây dựng trang danh sách việc làm.",
            solutionNote: "Kế thừa layout cha bằng @extends('layouts.app') và đặt danh sách công việc bên trong @section('content').",
            solutionCode: `{{-- resources/views/jobs/index.blade.php --}}
@extends('layouts.app')

@section('title', 'Danh sách việc làm')

@section('content')
    <h1>Tin tuyển dụng mới nhất</h1>
    @foreach ($jobs as $job)
        <div class="job-item">
            <h3>{{ $job->title }}</h3>
            <p>Số hồ sơ ứng tuyển: {{ $job->applications_count }}</p>
        </div>
    @endforeach
@endsection`
          }
        ]
      },
      {
        num: 2,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Sử dụng Eloquent ORM kết hợp phương thức withCount() để lấy danh sách tin tuyển dụng kèm theo số lượng hồ sơ ứng tuyển.",
            solutionNote: "Khai báo quan hệ applications() trong Model JobPost và truy vấn bằng JobPost::withCount('applications')->get(). Laravel tự sinh thuộc tính applications_count.",
            solutionCode: `// app/Models/JobPost.php
class JobPost extends Model
{
    public function applications()
    {
        return $this->hasMany(Application::class);
    }
}

// Trong JobController::index()
public function index()
{
    $jobs = JobPost::withCount('applications')->latest()->get();
    return view('jobs.index', compact('jobs'));
}`
          },
          {
            label: "b",
            points: 1,
            prompt: "Đăng ký một Custom Middleware kiểm tra xem tài khoản có phải nhà tuyển dụng (employer) hay không trước khi đăng tin.",
            solutionNote: "Tạo EmployerMiddleware kiểm tra Auth::user()->role === 'employer', đăng ký alias 'employer' trong Kernel.php và áp dụng lên route đăng tin.",
            solutionCode: `// app/Http/Middleware/EmployerMiddleware.php
namespace App\\Http\\Middleware;

use Closure;
use Illuminate\\Http\\Request;
use Illuminate\\Support\\Facades\\Auth;

class EmployerMiddleware
{
    public function handle(Request $request, Closure $next)
    {
        if (!Auth::check() || Auth::user()->role !== 'employer') {
            abort(403, 'Chỉ tài khoản nhà tuyển dụng mới có quyền đăng tin.');
        }

        return $next($request);
    }
}

// Đăng ký trong app/Http/Kernel.php ($routeMiddleware / $middlewareAliases):
// 'employer' => \\App\\Http\\Middleware\\EmployerMiddleware::class,`
          }
        ]
      }
    ]
  },
  {
    id: 24,
    page: 8,
    title: "Xây dựng hệ thống quản lý danh bạ khách hàng doanh nghiệp (Clients).",
    tags: ["Resource Controller", "expectsJson()", "Query Builder Paginate", "Sanctum"],
    parts: [
      {
        num: 1,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Khai báo Resource Controller cho module quản lý client và định nghĩa các route tương ứng.",
            solutionNote: "Tạo ClientController bằng --resource và đăng ký Route::resource('clients', ClientController::class) (hoặc apiResource cho API).",
            solutionCode: `// Tạo Resource Controller:
// php artisan make:controller ClientController --resource

// routes/web.php
use App\\Http\\Controllers\\ClientController;
Route::resource('clients', ClientController::class);

// Hoặc trong routes/api.php:
Route::apiResource('clients', ClientController::class);`
          },
          {
            label: "b",
            points: 1,
            prompt: "Sử dụng hàm request()->expectsJson() trong Controller để kiểm tra và trả về định dạng JSON nếu request yêu cầu API.",
            solutionNote: "Kiểm tra if ($request->expectsJson()) trả về response()->json($clients, 200), ngược lại trả về Blade view.",
            solutionCode: `public function index(Request $request)
{
    $clients = DB::table('clients')->paginate(15);

    if ($request->expectsJson()) {
        return response()->json([
            'status' => 'success',
            'data'   => $clients,
        ], 200);
    }

    return view('clients.index', compact('clients'));
}`
          }
        ]
      },
      {
        num: 2,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Sử dụng câu lệnh Query Builder để thực hiện phân trang dữ liệu khách hàng với 15 bản ghi trên một trang (paginate(15)).",
            solutionNote: "Dùng DB::table('clients')->orderBy('id', 'desc')->paginate(15).",
            solutionCode: `use Illuminate\\Support\\Facades\\DB;

$clients = DB::table('clients')
    ->orderBy('company_name', 'asc')
    ->paginate(15);`
          },
          {
            label: "b",
            points: 1,
            prompt: "Áp dụng cơ chế xác thực API với Laravel Sanctum để bảo vệ toàn bộ các endpoint của module khách hàng.",
            solutionNote: "Gắn middleware auth:sanctum lên nhóm API route chứa apiResource('clients', ...).",
            solutionCode: `// routes/api.php
use App\\Http\\Controllers\\ClientController;

Route::middleware('auth:sanctum')->group(function () {
    Route::apiResource('clients', ClientController::class);
});`
          }
        ]
      }
    ]
  },
  {
    id: 25,
    page: 9,
    title: "Xây dựng hệ thống quản lý vé xem phim trực tuyến.",
    tags: ["Route Regex", "Validation", "DB::transaction", "Auth & Gate"],
    parts: [
      {
        num: 1,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Định nghĩa Route nhận tham số mã ghế ngồi trên URL và ràng buộc định dạng chuỗi bằng biểu thức chính quy.",
            solutionNote: "Sử dụng ->where('seat_code', '[A-Z][0-9]{1,2}') (ví dụ A1, B12) để ràng buộc định dạng mã ghế.",
            solutionCode: `// routes/web.php
use App\\Http\\Controllers\\TicketController;

Route::get('/seats/{seat_code}', [TicketController::class, 'showSeat'])
    ->where('seat_code', '[A-Z][0-9]{1,2}')
    ->name('seats.show');`
          },
          {
            label: "b",
            points: 1,
            prompt: "Viết Validation kiểm tra thông tin đặt vé bao gồm số lượng ghế và mã suất chiếu hợp lệ.",
            solutionNote: "Kiểm tra seat_quantity là số nguyên >= 1 (và <= 10 tùy quy định), showtime_id tồn tại trong bảng showtimes qua rule exists:showtimes,id.",
            solutionCode: `$validated = $request->validate([
    'seat_quantity' => 'required|integer|min:1|max:10',
    'showtime_id'   => 'required|integer|exists:showtimes,id',
    'seat_ids'      => 'required|array',
    'seat_ids.*'    => 'integer|exists:seats,id',
], [
    'seat_quantity.required' => 'Vui lòng nhập số lượng ghế.',
    'seat_quantity.integer'  => 'Số lượng ghế phải là số nguyên.',
    'seat_quantity.min'      => 'Số lượng ghế tối thiểu là 1.',
    'showtime_id.exists'     => 'Mã suất chiếu không hợp lệ.',
]);`
          }
        ]
      },
      {
        num: 2,
        points: 2,
        items: [
          {
            label: "a",
            points: 1,
            prompt: "Sử dụng Database Transactions kết hợp Eloquent ORM để tạo vé đồng thời cập nhật trạng thái ghế đã được đặt trong cơ sở dữ liệu.",
            solutionNote: "Bọc quá trình kiểm tra ghế trống, tạo Ticket và cập nhật status = 'booked' cho Seat bên trong DB::transaction().",
            solutionCode: `use Illuminate\\Support\\Facades\\DB;
use App\\Models\\Seat;
use App\\Models\\Ticket;

public function book(Request $request)
{
    $validated = $request->validate([
        'seat_quantity' => 'required|integer|min:1|max:10',
        'showtime_id'   => 'required|integer|exists:showtimes,id',
        'seat_id'       => 'required|integer|exists:seats,id',
    ]);

    DB::transaction(function () use ($validated) {
        $seat = Seat::where('id', $validated['seat_id'])
            ->lockForUpdate()
            ->firstOrFail();

        if ($seat->status === 'booked') {
            throw new \\Exception('Ghế này đã được đặt trước đó!');
        }

        Ticket::create([
            'user_id'       => auth()->id(),
            'showtime_id'   => $validated['showtime_id'],
            'seat_id'       => $seat->id,
            'seat_quantity' => $validated['seat_quantity'],
        ]);

        $seat->update(['status' => 'booked']);
    });

    return redirect()->route('tickets.index')->with('success', 'Đặt vé thành công!');
}`
          },
          {
            label: "b",
            points: 1,
            prompt: "Cấu hình sử dụng Middleware auth kết hợp kiểm tra quyền hạn bằng Gate để xác định người dùng có quyền hủy vé đã đặt hay không.",
            solutionNote: "Gắn middleware auth lên route hủy vé, định nghĩa Gate 'cancel-ticket' trong AuthServiceProvider (chủ vé hoặc admin) và kiểm tra bằng Gate::allows().",
            solutionCode: `// 1. app/Providers/AuthServiceProvider.php (trong boot())
use Illuminate\\Support\\Facades\\Gate;
use App\\Models\\User;
use App\\Models\\Ticket;

Gate::define('cancel-ticket', function (User $user, Ticket $ticket) {
    return $user->id === $ticket->user_id || $user->role === 'admin';
});

// 2. routes/web.php
Route::delete('/tickets/{ticket}', [TicketController::class, 'cancel'])
    ->middleware('auth')
    ->name('tickets.cancel');

// 3. app/Http/Controllers/TicketController.php
public function cancel(Ticket $ticket)
{
    if (!Gate::allows('cancel-ticket', $ticket)) {
        abort(403, 'Bạn không có quyền hủy vé này.');
    }

    DB::transaction(function () use ($ticket) {
        $ticket->seat()->update(['status' => 'available']);
        $ticket->delete();
    });

    return back()->with('success', 'Đã hủy vé thành công!');
}`
          }
        ]
      }
    ]
  }
];
