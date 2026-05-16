export default function LoadingProgress({ progress, stage }) {
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[9999] flex items-center justify-center">
      <div className="bg-bg-header border border-gray-700 rounded-2xl p-8 max-w-md w-[90%] shadow-2xl">
        <div className="text-center mb-6">
          <h3 className="text-xl font-light text-gray-200 mb-2">Loading Chat</h3>
          <p className="text-sm text-gray-400">{stage}</p>
        </div>
        
        <div className="relative w-full h-2 bg-gray-800 rounded-full overflow-hidden mb-3">
          <div 
            className="absolute top-0 left-0 h-full bg-primary transition-all duration-300 ease-out rounded-full"
            style={{ width: `${progress}%` }}
          />
        </div>
        
        <div className="text-center text-sm text-primary font-semibold">
          {progress}%
        </div>
      </div>
    </div>
  );
}
