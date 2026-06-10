import { useRobotStore } from '@/models/useRobotStore';
import { Fragment, useCallback, useRef } from 'react';
import type { Swiper as SwiperType } from 'swiper';
import { Autoplay, EffectCoverflow, Keyboard, Navigation } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';

import 'swiper/css';
import 'swiper/css/effect-coverflow';
import 'swiper/css/navigation';

//轮播图
export default function RobotCarousel() {
    const { robots, currentIndex, setCurrentIndex } = useRobotStore();
    const swiperRef = useRef<SwiperType | null>(null);

    const handleSlideChange = useCallback(
        (swiper: SwiperType) => {
            setCurrentIndex(swiper.activeIndex);
        },
        [setCurrentIndex],
    );

    const handleCardClick = useCallback(
        (index: number) => {
            setCurrentIndex(index);
            swiperRef.current?.slideTo(index);
        },
        [setCurrentIndex],
    );
    if (robots.length === 0) return null;

    return (
        <Fragment>
            {/* 左右切换按钮 */}
            <button className="swiper-btn-prev absolute top-1/2 left-1 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/10 transition-colors hover:bg-white/20">
                <svg
                    className="h-16 w-16 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
            </button>
            <button className="swiper-btn-next absolute top-1/2 right-1 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white/16 transition-colors hover:bg-white/20">
                <svg
                    className="h-16 w-16 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
            </button>
            <div className="absolute right-0 bottom-6 left-0 z-10 px-12">
                <Swiper
                    modules={[EffectCoverflow, Keyboard, Navigation, Autoplay]}
                    effect="coverflow"
                    initialSlide={currentIndex}
                    // slidesPerView="auto"
                    centeredSlides
                    spaceBetween={40}
                    grabCursor
                    keyboard
                    // autoplay={{ delay: 2000, disableOnInteraction: false, pauseOnMouseEnter: true }}
                    navigation={{
                        prevEl: '.swiper-btn-prev',
                        nextEl: '.swiper-btn-next',
                    }}
                    coverflowEffect={{
                        rotate: 5,
                        stretch: 0,
                        depth: 80,
                        modifier: 1,
                        slideShadows: false,
                    }}
                    onSlideChange={handleSlideChange}
                    onSwiper={(s) => {
                        swiperRef.current = s;
                    }}
                    className="pb-2!"
                    style={{ maxWidth: '500px', margin: '0 auto' }}
                >
                    {robots.map((robot, index) => (
                        <SwiperSlide key={robot.id} style={{ width: '180px' }}>
                            <div
                                onClick={() => handleCardClick(index)}
                                className={`cursor-pointer rounded-xl border px-4 py-3 text-center transition-all duration-300 ${
                                    index === currentIndex
                                        ? 'scale-105 border-cyan-400/60 bg-cyan-500/15 shadow-[0_0_20px_rgba(0,200,255,0.25)]'
                                        : 'border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10'
                                }`}
                            >
                                <h3
                                    className={`truncate text-sm font-medium transition-colors duration-300 ${
                                        index === currentIndex ? 'text-white' : 'text-gray-400'
                                    }`}
                                >
                                    {robot.name}
                                </h3>
                                {robot.description && (
                                    <p className="mt-0.5 truncate text-xs text-gray-500">
                                        {robot.description}
                                    </p>
                                )}
                            </div>
                        </SwiperSlide>
                    ))}
                </Swiper>
            </div>
        </Fragment>
    );
}
