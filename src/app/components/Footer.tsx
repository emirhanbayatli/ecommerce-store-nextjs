import Link from "next/link";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-gray-50 border-t border-gray-300 py-12 px-6 md:px-16">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-gray-600">
        <div>
          <h2 className="font-semibold text-lg mb-4 text-black">Shop</h2>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/products" className="hover:text-black transition">
                All Products
              </Link>
            </li>
            <li>
              <Link
                href="/categories/laptops"
                className="hover:text-black transition"
              >
                Laptops
              </Link>
            </li>
            <li>
              <Link
                href="/categories/smartphones"
                className="hover:text-black transition"
              >
                Smartphones
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h2 className="font-semibold text-lg mb-4 text-black">Account</h2>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/cart" className="hover:text-black transition">
                Shopping Cart
              </Link>
            </li>
            <li>
              <Link href="/user/orders" className="hover:text-black transition">
                My Orders
              </Link>
            </li>
            <li>
              <Link href="/user/signIn" className="hover:text-black transition">
                Sign In
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h2 className="font-semibold text-lg mb-4 text-black">Support</h2>
          <ul className="space-y-2 text-sm">
            <li>
              <Link
                href="/user/reset-password"
                className="hover:text-black transition"
              >
                Reset Password
              </Link>
            </li>
            <li>
              <a
                href="mailto:orders@ecommerce.com"
                className="hover:text-black transition"
              >
                orders@ecommerce.com
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="mt-12 border-t border-gray-300 pt-8 max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex gap-6">
          <SocialIcon
            href="https://facebook.com"
            label="Facebook"
            svgPath="M504 256C504 119 393 8 256 8S8 119 8 256c0 123.5 90.6 225.9 209 240v-168h-63v-72h63v-56c0-62.1 37-96.2 93.7-96.2 27.1 0 55.3 4.8 55.3 4.8v61h-31.2c-30.8 0-40.4 19.1-40.4 38.7v47.6h68.8l-11 72h-57.8v168c118.4-14.1 209-116.5 209-240z"
          />
          <SocialIcon
            href="https://instagram.com"
            label="Instagram"
            svgPath="M194.4 211.7a53.3 53.3 0 1 0 59.3 88.7 53.3 53.3 0 1 0 -59.3-88.7zm142.3-68.4c-5.2-5.2-11.5-9.3-18.4-12c-18.1-7.1-57.6-6.8-83.1-6.5c-4.1 0-7.9 .1-11.2 .1c-3.3 0-7.2 0-11.4-.1c-25.5-.3-64.8-.7-82.9 6.5c-6.9 2.7-13.1 6.8-18.4 12s-9.3 11.5-12 18.4c-7.1 18.1-6.7 57.7-6.5 83.2c0 4.1 .1 7.9 .1 11.1s0 7-.1 11.1c-.2 25.5-.6 65.1 6.5 83.2c2.7 6.9 6.8 13.1 12 18.4s11.5 9.3 18.4 12c18.1 7.1 57.6 6.8 83.1 6.5c4.1 0 7.9-.1 11.2-.1c3.3 0 7.2 0 11.4 .1c25.5 .3 64.8 .7 82.9-6.5c6.9-2.7 13.1-6.8 18.4-12s9.3-11.5 12-18.4c7.2-18 6.8-57.4 6.5-83c0-4.2-.1-8.1-.1-11.4s0-7.1 .1-11.4c.3-25.5 .7-64.9-6.5-83l0 0c-2.7-6.9-6.8-13.1-12-18.4zm-67.1 44.5A82 82 0 1 1 178.4 324.2a82 82 0 1 1 91.1-136.4zm29.2-1.3c-3.1-2.1-5.6-5.1-7.1-8.6s-1.8-7.3-1.1-11.1s2.6-7.1 5.2-9.8s6.1-4.5 9.8-5.2s7.6-.4 11.1 1.1s6.5 3.9 8.6 7s3.2 6.8 3.2 10.6c0 2.5-.5 5-1.4 7.3s-2.4 4.4-4.1 6.2s-3.9 3.2-6.2 4.2s-4.8 1.5-7.3 1.5l0 0c-3.8 0-7.5-1.1-10.6-3.2zM448 96c0-35.3-28.7-64-64-64H64C28.7 32 0 60.7 0 96V416c0 35.3 28.7 64 64 64H384c35.3 0 64-28.7 64-64V96zM357 389c-18.7 18.7-41.4 24.6-67 25.9c-26.4 1.5-105.6 1.5-132 0c-25.6-1.3-48.3-7.2-67-25.9s-24.6-41.4-25.8-67c-1.5-26.4-1.5-105.6 0-132c1.3-25.6 7.1-48.3 25.8-67s41.5-24.6 67-25.8c26.4-1.5 105.6-1.5 132 0c25.6 1.3 48.3 7.1 67 25.8s24.6 41.4 25.8 67c1.5 26.3 1.5 105.4 0 131.9c-1.3 25.6-7.1 48.3-25.8 67z"
          />
          <SocialIcon
            href="https://x.com"
            label="X"
            svgPath="M389.2 48h70.6L305.6 224.2 487 464H345L233.7 318.6 106.5 464H35.8L200.7 275.5 26.8 48H172.4L272.9 180.9 389.2 48zM364.4 421.8h39.1L151.1 88h-42L364.4 421.8z"
          />
          <SocialIcon
            href="https://youtube.com"
            label="YouTube"
            svgPath="M549.7 124.1c-6.3-23.7-24.8-42.3-48.3-48.6C458.8 64 288 64 288 64S117.2 64 74.6 75.5c-23.5 6.3-42 24.9-48.3 48.6-11.4 42.9-11.4 132.3-11.4 132.3s0 89.4 11.4 132.3c6.3 23.7 24.8 41.5 48.3 47.8C117.2 448 288 448 288 448s170.8 0 213.4-11.5c23.5-6.3 42-24.2 48.3-47.8 11.4-42.9 11.4-132.3 11.4-132.3s0-89.4-11.4-132.3zm-317.5 213.5V175.2l142.7 81.2-142.7 81.2z"
          />
        </div>
        <div className="text-center text-sm text-gray-500 mt-6 md:mt-0">
          © {year} E-Commerce Store. All rights reserved.
        </div>
      </div>
    </footer>
  );
}

function SocialIcon({
  href,
  label,
  svgPath,
}: {
  href: string;
  label: string;
  svgPath: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="w-8 h-8 text-gray-700 hover:text-blue-600 transition-colors duration-200"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 576 512"
        fill="currentColor"
        className="w-8 h-8"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid meet"
      >
        <path d={svgPath} />
      </svg>
    </a>
  );
}
