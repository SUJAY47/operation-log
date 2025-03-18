const Footer = () => {
    const currentYear = new Date().getFullYear();
    
    return (
      <footer className="bg-gray-800 text-white py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="mb-4 md:mb-0">
              <div className="flex items-center">
                {/* Logo */}
                <div className="bg-blue-500 rounded-full h-8 w-8 flex items-center justify-center text-sm font-bold mr-2">
                  DC
                </div>
                <span className="font-semibold">Die Cutting Log</span>
              </div>
              <p className="mt-2 text-sm text-gray-400">
                Streamlining die cutting operations
              </p>
            </div>
          </div>
          
          <div className="mt-8 border-t border-gray-700 pt-4">
            <p className="text-gray-400 text-sm text-center">
              © {currentYear} Die Cutting Log. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    );
  };
  
  export default Footer;