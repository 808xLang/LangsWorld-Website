import { useEffect, useState } from "react";
import {
  Box,
  HStack,
  Icon,
  IconButton,
  Image,
  Text,
  Tooltip,
  VStack,
} from "@chakra-ui/react";
import Slider from "react-slick";
import {
  FaApple,
  FaSpotify,
  FaSoundcloud,
  FaYoutube,
  FaPlay,
  FaPause,
} from "react-icons/fa";
import SwipeHint from "./swipe";
import { usePlayer } from "../components/player/PlayerContext";

const albums = [
  {
    id: "songwars",
    title: "Song Wars (Exclusive Premiere)",
    artist: "808Lang",
    cover: "/images/album-cover.jpg",
    audioSrc: "/tapes/SW.mp3",
  },
  {
    id: "flu",
    title: "Flu",
    artist: "808Lang",
    cover: "/images/random2.jpg",
    audioSrc: "/tapes/practice10.mp3",
  },
  {
    id: "LW2",
    title: "LangsWorld 2",
    artist: "808Lang",
    cover: "/images/random.gif",
    audioSrc: "/tapes/MidnightWave.mp3",
  },
];

const streamingLinks = [
  {
    label: "Apple Music",
    href: "https://music.apple.com/us/artist/808lang/1534681265",
    icon: FaApple,
  },
  {
    label: "Spotify",
    href: "https://open.spotify.com/artist/1Pn5HQaSLxLDIk8tt7PCfR",
    icon: FaSpotify,
  },
  {
    label: "SoundCloud",
    href: "https://soundcloud.com/808lang",
    icon: FaSoundcloud,
  },
  {
    label: "YouTube",
    href: "https://www.youtube.com/@808lang",
    icon: FaYoutube,
  },
];

export default function ViewTapes() {
  const { play, track, isPlaying } = usePlayer();

  const [currentSlide, setCurrentSlide] = useState(0);
  const [visibleSlides, setVisibleSlides] = useState(3);

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      if (width < 768) {
        setVisibleSlides(1);
      } else if (width < 1024) {
        setVisibleSlides(2);
      } else {
        setVisibleSlides(3);
      }
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const settings = {
    className: "center",
    infinite: true,
    speed: 500,
    centerMode: true,
    centerPadding: "0px",
    slidesToShow: 3,
    focusOnSelect: true, // tap a side card to bring it to the center
    responsive: [
      { breakpoint: 1024, settings: { slidesToShow: 2 } },
      { breakpoint: 768, settings: { slidesToShow: 1 } },
    ],
    afterChange: (index: number) => setCurrentSlide(index),
  };

  return (
    <Box
      bgGradient="linear(to-br, rgba(15, 23, 42, 1), #050505ff, rgba(15, 23, 42, 1))"
      minH="100vh"
      py={12}
      px={4}
    >
      {/* <Text
        fontSize="5xl"
        fontWeight="bold"
        bgGradient="linear(to-r, purple.400, pink.400)"
        bgClip="text"
        textAlign="center"
        mb={4}
      >
        Tapes
      </Text> */}

      <HStack justify="center" spacing={2} mb={8}>
        <Text color="gray.400" fontSize="sm">
          Listen everywhere
        </Text>
        {streamingLinks.map(({ label, href, icon }) => (
          <Tooltip key={label} label={label} hasArrow>
            <IconButton
              as="a"
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open 808Lang on ${label}`}
              icon={<Icon as={icon} boxSize={5} />}
              variant="ghost"
              color="white"
              isRound
              _hover={{ bg: "whiteAlpha.200", transform: "translateY(-2px)" }}
            />
          </Tooltip>
        ))}
      </HStack>

      <SwipeHint />

      <Slider {...settings}>
        {albums.map((album, index) => {
          const isCenter =
            visibleSlides > 1 &&
            index ===
              (currentSlide + Math.floor(visibleSlides / 2)) % albums.length;
          const isThisPlaying = track?.id === album.id && isPlaying;

          return (
            <Box
              key={album.id}
              transform={
                visibleSlides > 2
                  ? isCenter
                    ? "scale(.9) translateY(10px)"
                    : "scale(0.6) translateY(-75px)"
                  : "scale(1)"
              }
              opacity={visibleSlides > 2 ? (isCenter ? 1 : 0.6) : 1}
              zIndex={isCenter ? 1 : 0}
              transition="all 0.5s ease"
              display="flex"
              justifyContent="center"
              alignItems="center"
              minH="60vh"
              px={2}
            >
              <VStack spacing={4}>
                <Box position="relative">
                  <Image
                    src={album.cover}
                    alt={`${album.title} cover`}
                    borderRadius="xl"
                    boxSize="280px"
                    objectFit="cover"
                    shadow="lg"
                    border="3px solid"
                    borderColor={isThisPlaying ? "pink.400" : "transparent"}
                    transition="border-color 0.3s"
                  />
                  <IconButton
                    aria-label={
                      isThisPlaying
                        ? `Pause ${album.title}`
                        : `Play ${album.title}`
                    }
                    icon={isThisPlaying ? <FaPause /> : <FaPlay />}
                    onClick={() =>
                      play({
                        id: album.id,
                        title: album.title,
                        url: album.audioSrc,
                        cover: album.cover,
                      })
                    }
                    isRound
                    size="lg"
                    position="absolute"
                    bottom={3}
                    right={3}
                    bgGradient="linear(to-r, purple.500, pink.500)"
                    color="white"
                    boxShadow="xl"
                    _hover={{ transform: "scale(1.1)" }}
                  />
                </Box>

                <Box textAlign="center">
                  <Text fontSize="xl" fontWeight="bold" color="white">
                    {album.title}
                  </Text>
                  <Text fontSize="md" color="white" fontWeight="semibold">
                    {album.artist}
                  </Text>
                  {isThisPlaying && (
                    <Text fontSize="sm" color="pink.300" mt={1}>
                      Now playing
                    </Text>
                  )}
                </Box>
              </VStack>
            </Box>
          );
        })}
      </Slider>
    </Box>
  );
}