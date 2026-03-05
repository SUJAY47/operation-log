const Footer = () => {
    const currentYear = new Date().getFullYear();
    
    return (
      <footer className="bg-gray-800 text-white py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
          
          <div className="mt-8 border-t border-gray-700 pt-4">
            <p className="text-gray-400 text-sm text-center">
              © {currentYear} Die Cutting Log
            </p>
          </div>
        </div>
      </footer>
    );
  };
  
  export default Footer;