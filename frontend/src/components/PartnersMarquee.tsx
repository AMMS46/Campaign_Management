export default function PartnersMarquee() {
  const logos = ['Nike', 'Adidas', 'Amazon', 'Walmart', 'Target', 'Best Buy', 'Apple', 'Google']
  return (
    <div className="overflow-hidden">
      <div className="flex gap-16 animate-[marquee_20s_linear_infinite] whitespace-nowrap">
        {Array.from({ length: 2 }).map((_, idx) => (
          <div key={idx} className="flex gap-16 items-center">
            {logos.map(l => (
              <div key={l} className="text-2xl font-bold text-gray-500 opacity-60">{l}</div>
            ))}
          </div>
        ))}
      </div>
      <style>{`@keyframes marquee { 0% { transform: translateX(0);} 100% { transform: translateX(-50%);} }`}</style>
    </div>
  )
}


