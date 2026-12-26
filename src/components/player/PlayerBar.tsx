import {
  Box,
  Flex,
  IconButton,
  Image,
  Slider,
  SliderFilledTrack,
  SliderThumb,
  SliderTrack,
  Text,
  HStack,
} from "@chakra-ui/react";

import {
  FaPlay,
  FaPause,
  FaVolumeUp,
  FaVolumeDown,
  FaVolumeMute,
} from "react-icons/fa";
import { usePlayer } from "./PlayerContext";
import { useEffect, useState, useRef } from "react";
import { loadPeaks } from "./peaks";

const FALLBACK_BARS = 80;

function formatTime(s: number) {
  if (!isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60)
    .toString()
    .padStart(2, "0");
  return `${m}:${sec}`;
}

export default function PlayerBar() {
  const {
    track,
    isPlaying,
    currentTime,
    duration,
    toggle,
    seek,
    volume,
    setVolume,
  } = usePlayer();
  const volumeBeforeMute = useRef(1);
  const toggleMute = () => {
    if (volume > 0) {
      volumeBeforeMute.current = volume;
      setVolume(0);
    } else {
      setVolume(volumeBeforeMute.current || 0.8);
    }
  };
  const [fetched, setFetched] = useState<{
    id: string;
    peaks: number[];
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (track && !(track.peaks && track.peaks.length > 0)) {
      loadPeaks(track.url)
        .then((p) => {
          if (!cancelled) setFetched({ id: track.id, peaks: p });
        })
        .catch(() => {
          // fetch or decode failed: stay on the flat bars
        });
    }
    return () => {
      cancelled = true;
    };
  }, [track]);

  if (!track) return null;

  const progress = duration > 0 ? currentTime / duration : 0;
  const peaks =
    track.peaks && track.peaks.length > 0
      ? track.peaks
      : fetched?.id === track.id
        ? fetched.peaks
        : Array(FALLBACK_BARS).fill(0.4);

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    seek(Math.min(Math.max(ratio, 0), 1) * duration);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") seek(Math.min(currentTime + 5, duration));
    if (e.key === "ArrowLeft") seek(Math.max(currentTime - 5, 0));
  };

  return (
    <>
      {/* Spacer so the fixed bar never covers the bottom of a page */}
      <Box h="88px" />

      <Flex
        position="fixed"
        bottom={0}
        left={0}
        right={0}
        zIndex={1000}
        h="80px"
        px={{ base: 3, md: 6 }}
        align="center"
        gap={{ base: 3, md: 4 }}
        bg="rgba(15, 23, 42, 0.95)"
        backdropFilter="blur(12px)"
        borderTop="1px solid"
        borderColor="whiteAlpha.200"
        color="white"
      >
        {track.cover && (
          <Image
            src={track.cover}
            alt=""
            boxSize="48px"
            borderRadius="md"
            objectFit="cover"
            display={{ base: "none", sm: "block" }}
          />
        )}

        <IconButton
          aria-label={isPlaying ? "Pause" : "Play"}
          icon={isPlaying ? <FaPause /> : <FaPlay />}
          onClick={toggle}
          isRound
          bgGradient="linear(to-r, purple.500, pink.500)"
          color="white"
          _hover={{ transform: "scale(1.08)" }}
        />

        <Text
          fontWeight="semibold"
          noOfLines={1}
          w={{ base: "80px", md: "160px" }}
          flexShrink={0}
        >
          {track.title}
        </Text>

        <Text
          fontSize="sm"
          color="gray.400"
          display={{ base: "none", md: "block" }}
        >
          {formatTime(currentTime)}
        </Text>

        {/* Waveform scrubber */}
        <Flex
          flex={1}
          h="48px"
          align="center"
          gap="2px"
          cursor="pointer"
          role="slider"
          tabIndex={0}
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={Math.floor(duration)}
          aria-valuenow={Math.floor(currentTime)}
          onClick={handleSeek}
          onKeyDown={handleKeyDown}
        >
          {peaks.map((peak, i) => (
            <Box
              key={i}
              flex={1}
              h={`${Math.max(peak, 0.08) * 100}%`}
              borderRadius="full"
              bg={i / peaks.length < progress ? "pink.400" : "whiteAlpha.300"}
              transition="background 0.15s"
            />
          ))}
        </Flex>

        <Text
          fontSize="sm"
          color="gray.400"
          display={{ base: "none", md: "block" }}
        >
          {formatTime(duration)}
        </Text>
        <HStack
          spacing={2}
          w="140px"
          display={{ base: "none", md: "flex" }}
          sx={{
            "@media (hover: none) and (pointer: coarse)": { display: "none" },
          }}
        >
          <IconButton
            aria-label={volume === 0 ? "Unmute" : "Mute"}
            icon={
              volume === 0 ? (
                <FaVolumeMute />
              ) : volume < 0.5 ? (
                <FaVolumeDown />
              ) : (
                <FaVolumeUp />
              )
            }
            size="sm"
            variant="ghost"
            color="white"
            onClick={toggleMute}
          />
          <Slider
            aria-label="Volume"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={setVolume}
          >
            <SliderTrack bg="whiteAlpha.300">
              <SliderFilledTrack bg="pink.400" />
            </SliderTrack>
            <SliderThumb boxSize={3} />
          </Slider>
        </HStack>
      </Flex>
    </>
  );
}
