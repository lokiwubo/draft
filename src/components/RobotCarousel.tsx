import { useRobotStore } from '@/models/useRobotStore'
import { Swiper, SwiperSlide } from 'swiper/react'
import { EffectCoverflow, Keyboard } from 'swiper/modules'
import type { Swiper as SwiperType } from 'swiper'

import 'swiper/css'
import 'swiper/css/effect-coverflow'

export default function RobotCarousel() {
  const { robots, currentIndex, setCurrentIndex } = useRobotStore()

  if (robots.length === 0) return null

  const handleSlideChange = (swiper: SwiperType) => {
    setCurrentIndex(swiper.activeIndex)
  }

  return (
    <div className="absolute bottom-6 left-0 right-0 z-10 px-4">
      <Swiper
        modules={[EffectCoverflow, Keyboard]}
        effect="coverflow"
        initialSlide={currentIndex}
        slidesPerView="auto"
        centeredSlides
        spaceBetween={20}
        grabCursor
        keyboard
        coverflowEffect={{
          rotate: 5,
          stretch: 0,
          depth: 80,
          modifier: 1,
          slideShadows: false,
        }}
        onSlideChange={handleSlideChange}
        className="!pb-2"
        style={{ maxWidth: '500px', margin: '0 auto' }}
      >
        {robots.map((robot, index) => (
          <SwiperSlide
            key={robot.id}
            style={{ width: '180px' }}
          >
            <div
              className={`rounded-xl border px-4 py-3 text-center cursor-pointer transition-all duration-300 ${
                index === currentIndex
                  ? 'border-cyan-400/60 bg-cyan-500/10 shadow-[0_0_15px_rgba(0,200,255,0.2)]'
                  : 'border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10'
              }`}
            >
              {/* 机器人图标 */}
              <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-gradient-to-br from-cyan-400/20 to-blue-500/20 flex items-center justify-center border border-cyan-400/30">
                <svg
                  className="w-5 h-5 text-cyan-300"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8.25 3v1.5M4.5 8.25H3m18 0h-1.5M4.5 12H3m18 0h-1.5m-15 3.75H3m18 0h-1.5M8.25 19.5V21M12 3v1.5m0 15V21m3.75-18v1.5m0 15V21m-9-1.5h10.5a2.25 2.25 0 0 0 2.25-2.25V6.75a2.25 2.25 0 0 0-2.25-2.25H6.75A2.25 2.25 0 0 0 4.5 6.75v10.5a2.25 2.25 0 0 0 2.25 2.25Zm.75-12h9v9h-9v-9Z"
                  />
                </svg>
              </div>

              <h3 className="text-cyan-200 text-sm font-medium truncate">
                {robot.name}
              </h3>
              {robot.description && (
                <p className="text-gray-500 text-xs mt-0.5 truncate">
                  {robot.description}
                </p>
              )}
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  )
}
