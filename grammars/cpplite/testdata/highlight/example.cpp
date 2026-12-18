#include <vector>
// <- keyword.import
//       ^ string

namespace app {
// <- keyword.type
//        ^ module

template <typename T>
// <- keyword
//        ^ keyword.type
//                 ^ type
[[nodiscard]] constexpr T twice(T x) noexcept { return x * 2; }
// <- punctuation.special
//^ attribute
//            ^ keyword.modifier
//                        ^ function
//                                   ^ keyword.modifier

class Widget final : public Base {
// <- keyword.type
//    ^ type
//           ^ keyword.modifier
//                   ^ keyword.modifier
//                          ^ type
public:
	virtual void draw() const;
	// <- keyword.modifier
	//           ^ function
};

void Widget::draw() const {
//   ^ module
//           ^ function
	std::string s = R"(raw \n)" + "a\n"s;
	// <- module
	//   ^ type
	//              ^ string
	//                              ^ string.escape
	//                                 ^ string.special
	auto n = 1'000ULL + 12_km;
	// <- type.builtin
	//       ^ number
	this->count = nullptr == p ? true : false;
	// <- variable.builtin
	//    ^ property
	//            ^ constant.builtin
	//                           ^ boolean
	auto f = [&](int x) { return x; };
	try { v.push_back(n); } catch (...) { throw; }
	// <- keyword.exception
	//      ^ function.method.call
	//                      ^ keyword.exception
	co_await std::move(task);
	// <- keyword.coroutine
	//            ^ function.call
}

}
