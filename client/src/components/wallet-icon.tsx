export default function WalletIcon() {
  return (
    <div className="relative">
      {/* Main wallet body - light blue-gray like in image */}
      <div className="w-28 h-36 bg-blue-100 rounded-2xl flex items-center justify-center relative overflow-hidden border border-blue-200">
        {/* Left side binding holes */}
        <div className="absolute left-4 top-1/2 transform -translate-y-1/2 space-y-2">
          <div className="w-3 h-3 bg-white rounded-full border border-gray-200"></div>
          <div className="w-3 h-3 bg-white rounded-full border border-gray-200"></div>
          <div className="w-3 h-3 bg-white rounded-full border border-gray-200"></div>
        </div>
        
        {/* Center card slot with Ethereum symbol */}
        <div className="w-10 h-12 bg-gray-500 rounded-lg flex items-center justify-center">
          <div className="w-7 h-8 bg-gray-600 rounded flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-white">
              <path
                d="M7 0.5L2.5 7.5L7 10L11.5 7.5L7 0.5Z"
                fill="currentColor"
              />
              <path
                d="M7 10.8L2.5 8.2L7 13.5L11.5 8.2L7 10.8Z"
                fill="currentColor"
                opacity="0.7"
              />
            </svg>
          </div>
        </div>
      </div>
      
      {/* Bitcoin overlay circle - exact orange like in image */}
      <div className="absolute -right-3 -bottom-3 w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center border-4 border-white">
        <span className="text-white text-lg font-bold">₿</span>
      </div>
    </div>
  );
}