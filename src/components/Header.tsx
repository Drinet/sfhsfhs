import { Link } from 'react-router-dom';
import { Pencil } from 'lucide-react';

export function Header() {
  return (
    <header className="bg-white border-b border-gray-100 sticky top-0 z-50 backdrop-blur-sm bg-white/90">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <span className="text-2xl font-heading font-bold text-navy">SiteSprint</span>
        </Link>
        <nav className="hidden md:flex items-center gap-8">
          <Link to="/faq" className="text-gray-700 hover:text-teal transition-colors duration-200">
            FAQ
          </Link>
          <a href="mailto:hello@sitesprint.app" className="text-gray-700 hover:text-teal transition-colors duration-200">
            Contact
          </a>
          <Link
            to="/draw"
            className="relative group bg-gradient-to-r from-blue-600 via-blue-500 to-blue-600 text-white px-6 py-2.5 rounded-lg font-bold hover:from-blue-700 hover:via-blue-600 hover:to-blue-700 transition-all duration-300 shadow-lg hover:shadow-2xl overflow-hidden"
          >
            <span className="absolute inset-0 w-full h-full">
              <span className="absolute top-0 left-0 w-4 h-4 bg-white/40 rounded-full animate-ping" style={{ animationDuration: '2s' }}></span>
              <span className="absolute top-0 right-0 w-3 h-3 bg-white/40 rounded-full animate-ping" style={{ animationDuration: '2.5s', animationDelay: '0.3s' }}></span>
              <span className="absolute bottom-0 left-0 w-3 h-3 bg-white/40 rounded-full animate-ping" style={{ animationDuration: '2.2s', animationDelay: '0.6s' }}></span>
              <span className="absolute bottom-0 right-0 w-4 h-4 bg-white/40 rounded-full animate-ping" style={{ animationDuration: '2.7s', animationDelay: '0.9s' }}></span>
            </span>
            <span className="relative flex items-center gap-2 animate-pulse">
              <Pencil className="w-5 h-5" />
              Draw Your Site
            </span>
          </Link>
          <Link
            to="/order"
            className="bg-orange text-white px-6 py-2.5 rounded-lg font-medium hover:bg-orange/90 transition-all duration-200 shadow-sm hover:shadow-md"
          >
            Order Now
          </Link>
        </nav>
      </div>
    </header>
  );
}
