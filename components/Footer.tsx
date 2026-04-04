import Link from 'next/link';

export function Footer() {
    return (
        <footer className="py-10 border-t border-white/5 text-center text-zinc-600 text-xs font-mono relative z-10 bg-[#030303]">
            <div className="max-w-7xl mx-auto px-[clamp(1rem,3vw,2rem)] flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                    <div className="w-5 h-4 flex flex-col justify-between opacity-50">
                        <div className="w-full h-[2px] bg-white rounded-full" />
                        <div className="w-full h-[2px] bg-white rounded-full" />
                        <div className="w-full h-[2px] bg-white rounded-full" />
                    </div>
                    <span>© {new Date().getFullYear()} NEXTXAI. ALL RIGHTS RESERVED.</span>
                </div>
                <div className="flex gap-6">
                    <Link href="/terms" className="hover:text-white transition-colors no-underline">Terms</Link>
                    <Link href="/privacy" className="hover:text-white transition-colors no-underline">Privacy</Link>
                    <Link href="/about" className="hover:text-white transition-colors no-underline">About</Link>
                    <Link href="/pricing" className="hover:text-white transition-colors no-underline">Pricing</Link>
                </div>
            </div>
        </footer>
    );
}
