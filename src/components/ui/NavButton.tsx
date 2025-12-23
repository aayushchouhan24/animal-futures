import { useAudio } from "../../hooks/useAudio";

const NavButton = ({ onClick, className }: { onClick: () => void, className?: string }) => {
    const click = useAudio("click");
    const hover = useAudio("hover");

    return (
        <button
            onClick={() => {
                click.play();
                onClick();
            }}
            onMouseEnter={() => {                
                hover.play();
            }}
       
            className={`bg-white text-[#2622f7] w-14 h-14 cursor-pointer rounded-full pointer-events-auto flex items-center justify-center shadow-lg hover:scale-105 hover:shadow-2xl transition ${className}`}>
            <svg viewBox="0 0 20 20" width="26" height="26" fill="currentColor">
                <path d="M5 16.131V3.87a1 1 0 0 1 1.555-.833l9.197 6.132a1 1 0 0 1 0 1.664l-9.197 6.131A1 1 0 0 1 5 16.131Z" />
            </svg>
        </button>)
}
export default NavButton