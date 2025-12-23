import { useAudio } from "../../hooks/useAudio";

const Button = ({ children, color = 'bg-[#2622f7]' }: { children: React.ReactNode, color?: string }) => {
    const click = useAudio("click");
    const hover = useAudio("bubble_hover");

    return (
        <div onClick={() => click.play()} onMouseEnter={() => hover.play()} className="relative pointer-events-auto flex items-center justify-center group cursor-pointer transition-all font-wilberforce">
            <span className={`absolute left-0 top-1 w-full h-full ${color} brightness-60 rounded-lg -z-10 group-hover:translate-y-0.5 transition-all duration-200`}></span>
            <span className={`uppercase font-bold text-xl text-white ${color} px-6 py-4 rounded-lg transition-all duration-200 group-hover:-translate-y-0.25`}>
                <span className="group-hover:scale-105">{children}</span>
            </span>
        </div>

    )
}

export default Button