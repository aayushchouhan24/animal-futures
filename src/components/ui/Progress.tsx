const Progress = ({ progress = 0 }: { progress: number }) => {
    return (
        <div className="bg-white/40 rounded-full w-full h-2 overflow-hidden">
            <div className={`bg-white h-full transition-all duration-400 ease-in-out ${progress === 0 ? 'ml-auto' : '' }`} style={{ width: `${progress}%` }}></div>
        </div>
    )
}

export default Progress