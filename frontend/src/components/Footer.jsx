import { Link } from "react-router-dom";
import { FiFacebook, FiInstagram, FiLinkedin } from "react-icons/fi";
import { SiTiktok } from "react-icons/si";

const socialLinks = [
  { label: "Facebook", href: "https://www.facebook.com/share/1Cb6fUXwPn/", Icon: FiFacebook },
  { label: "Instagram", href: "https://www.instagram.com/skardu_00/", Icon: FiInstagram },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/muhammad-dawood-751847273/", Icon: FiLinkedin },
  { label: "TikTok", href: "https://vm.tiktok.com/ZS9mNFjwt8CF4-aOZLN/", Icon: SiTiktok },
];

const footerLinks = [
  {
    title: "Shop",
    links: [
      { label: "Shop All", to: "/shop" },
      { label: "Categories", to: "/categories" },
      { label: "Deals", to: "/deals" },
      { label: "My Orders", to: "/orders" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Help Center", to: "/#contact" },
      { label: "Track Order", to: "/orders" },
      { label: "Returns", to: "/#contact" },
      { label: "Shipping Info", to: "/#contact" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Us", to: "/#about" },
      { label: "Contact", to: "/#contact" },
    ],
  },
];

const Footer = () => {
  return (
    <footer className="bg-gray-900 dark:bg-black text-gray-300 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-2 md:grid-cols-5 gap-8">
        <div className="col-span-2">
          <span className="text-2xl font-extrabold tracking-tight text-white">
            Online <span className="text-amber-400">Skardu</span>
          </span>
          <p className="mt-3 text-sm text-gray-400 max-w-xs">
            Discover and shop products from our online catalogue.
          </p>
          <div className="flex gap-3 mt-4">
            {socialLinks.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Visit Online Skardu on ${label}`}
                className="w-9 h-9 flex items-center justify-center rounded-full bg-gray-800 hover:bg-brand-600 transition-colors"
              >
                <Icon size={16} />
              </a>
            ))}
          </div>
        </div>

        {footerLinks.map((col) => (
          <div key={col.title}>
            <h4 className="text-white font-semibold mb-3">{col.title}</h4>
            <ul className="space-y-2 text-sm">
              {col.links.map((link) => (
                <li key={link.label}>
                  <Link to={link.to} className="hover:text-brand-400 transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-gray-800 py-4 text-center text-xs text-gray-500">
        © {new Date().getFullYear()} Online Skardu. All rights reserved.
      </div>
    </footer>
  );
};

export default Footer;
