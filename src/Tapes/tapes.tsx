import { useState } from "react";
import {
  Box,
  Button,
  Grid,
  HStack,
  Icon,
  IconButton,
  Image,
  Text,
  Tooltip,
  VStack,
  Flex,
} from "@chakra-ui/react";
import {
  FaApple,
  FaSpotify,
  FaSoundcloud,
  FaYoutube,
  FaPlay,
  FaPause,
} from "react-icons/fa";
import { usePlayer } from "../components/player/PlayerContext";

const albums = [
  {
    id: "songwars",
    title: "Song Wars (Exclusive Premiere)",
    artist: "808Lang",
    cover: "/images/album-cover.jpg",
    tracks: [
      {
        id: "songwars-main",
        title: "Song Wars",
        audioSrc: "/tapes/SW.mp3",
      },
    ],
  },
  {
    id: "flu",
    title: "Flu",
    artist: "808Lang",
    cover: "/images/random2.jpg",
    tracks: [
      {
        id: "flu-main",
        title: "Flu",
        audioSrc: "/tapes/practice10.mp3",
      },
    ],
  },
  {
    id: "LW2",
    title: "LangsWorld 2",
    artist: "808Lang",
    cover: "/images/random.gif",
    tracks: [
      {
        id: "lw2-main",
        title: "LangsWorld 2",
        audioSrc: "/tapes/MidnightWave.mp3",
      },
    ],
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
  const { play, toggle, track, isPlaying } = usePlayer();

  const featuredAlbum = albums[0];
  const otherAlbums = albums.slice(1);

  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);

  const selectedAlbum =
    albums.find((album) => album.id === selectedAlbumId) ?? null;

  const playTrack = (
    album: (typeof albums)[number],
    song: (typeof albums)[number]["tracks"][number],
  ) => {
    const isCurrentTrack = track?.id === song.id;

    if (isCurrentTrack) {
      toggle();
      return;
    }

    play({
      id: song.id,
      title: song.title,
      url: song.audioSrc,
      cover: album.cover,
    });
  };

  const isAlbumPlaying = (album: (typeof albums)[number]) =>
    album.tracks.some((song) => track?.id === song.id && isPlaying);

  return (
    <Box
      bgGradient="linear(to-br, rgba(15, 23, 42, 1), #050505, rgba(15, 23, 42, 1))"
      minH="100vh"
      py={{ base: 8, md: 14 }}
      px={{ base: 4, md: 8 }}
    >
      <Box maxW="1200px" mx="auto">
        {/* Featured tape */}
        <Box mb={12}>
          <Text
            color="purple.300"
            fontSize="sm"
            fontWeight="bold"
            letterSpacing="widest"
            mb={4}
          >
            FEATURED TAPE
          </Text>

          <Flex
            direction={{ base: "column", md: "row" }}
            align="center"
            gap={{ base: 6, md: 10 }}
            bg="whiteAlpha.100"
            border="1px solid"
            borderColor="whiteAlpha.200"
            borderRadius="2xl"
            p={{ base: 4, md: 8 }}
            boxShadow="2xl"
          >
            <Image
              src={featuredAlbum.cover}
              alt={`${featuredAlbum.title} cover`}
              boxSize={{ base: "100%", md: "340px" }}
              maxW={{ base: "100%", md: "340px" }}
              aspectRatio="1"
              objectFit="cover"
              borderRadius="xl"
              shadow="2xl"
            />

            <VStack
              align={{ base: "center", md: "flex-start" }}
              textAlign={{ base: "center", md: "left" }}
              spacing={4}
              flex="1"
            >
              <Text color="purple.300" fontSize="sm" fontWeight="bold">
                LANGSWORLD EXCLUSIVE
              </Text>

              <Text
                color="white"
                fontSize={{ base: "2xl", md: "4xl" }}
                fontWeight="bold"
              >
                {featuredAlbum.title}
              </Text>

              <Text color="gray.300" fontSize="lg">
                {featuredAlbum.artist}
              </Text>

              <Button
                leftIcon={
                  track?.id === featuredAlbum.tracks[0].id && isPlaying ? (
                    <FaPause />
                  ) : (
                    <FaPlay />
                  )
                }
                colorScheme="purple"
                size="lg"
                borderRadius="full"
                onClick={() =>
                  playTrack(featuredAlbum, featuredAlbum.tracks[0])
                }
              >
                {track?.id === featuredAlbum.tracks[0].id
                  ? isPlaying
                    ? "Pause Tape"
                    : "Resume Tape"
                  : "Play Tape"}
              </Button>

              <Button
                variant="ghost"
                color="white"
                onClick={() => setSelectedAlbumId(featuredAlbum.id)}
              >
                View Tracklist
              </Button>
            </VStack>
          </Flex>
        </Box>

        {/* Other tapes */}
        <Box mb={12}>
          <Text color="white" fontSize="2xl" fontWeight="bold" mb={6}>
            More Tapes
          </Text>

          <Grid
            templateColumns={{
              base: "repeat(2, minmax(0, 1fr))",
              md: "repeat(3, minmax(0, 1fr))",
              lg: "repeat(4, minmax(0, 1fr))",
            }}
            gap={{ base: 4, md: 6 }}
          >
            {otherAlbums.map((album) => (
              <Box
                key={album.id}
                bg="whiteAlpha.100"
                border="1px solid"
                borderColor="whiteAlpha.200"
                borderRadius="xl"
                p={3}
                cursor="pointer"
                transition="all 0.2s"
                _hover={{
                  transform: "translateY(-4px)",
                  bg: "whiteAlpha.200",
                }}
                onClick={() => setSelectedAlbumId(album.id)}
              >
                <Box position="relative">
                  <Image
                    src={album.cover}
                    alt={`${album.title} cover`}
                    aspectRatio="1"
                    w="100%"
                    objectFit="cover"
                    borderRadius="lg"
                  />

                  <IconButton
                    aria-label={`Play ${album.title}`}
                    icon={<FaPlay />}
                    isRound
                    colorScheme="purple"
                    position="absolute"
                    bottom={2}
                    right={2}
                    onClick={(event) => {
                      event.stopPropagation();
                      playTrack(album, album.tracks[0]);
                    }}
                  />
                </Box>

                <Text color="white" fontWeight="bold" mt={3} noOfLines={1}>
                  {album.title}
                </Text>

                <Text color="gray.400" fontSize="sm">
                  {album.artist}
                </Text>
              </Box>
            ))}
          </Grid>
        </Box>

        {/* Selected album tracklist */}
        {selectedAlbum && (
          <Box
            bg="whiteAlpha.100"
            border="1px solid"
            borderColor="whiteAlpha.200"
            borderRadius="2xl"
            p={{ base: 4, md: 6 }}
            mb={12}
          >
            <HStack justify="space-between" mb={5}>
              <Text color="white" fontSize="xl" fontWeight="bold">
                {selectedAlbum.title}
              </Text>

              <Button
                size="sm"
                variant="ghost"
                color="gray.300"
                onClick={() => setSelectedAlbumId(null)}
              >
                Close
              </Button>
            </HStack>

            <VStack align="stretch" spacing={2}>
              {selectedAlbum.tracks.map((song, index) => {
                const isCurrent = track?.id === song.id;
                const playing = isCurrent && isPlaying;

                return (
                  <HStack
                    key={song.id}
                    p={3}
                    borderRadius="lg"
                    bg={isCurrent ? "whiteAlpha.200" : "transparent"}
                    _hover={{ bg: "whiteAlpha.200" }}
                    justify="space-between"
                  >
                    <HStack spacing={3} minW={0}>
                      <Text color="gray.400">{index + 1}</Text>
                      <Text color={isCurrent ? "purple.300" : "white"}>
                        {song.title}
                      </Text>
                    </HStack>

                    <IconButton
                      aria-label={playing ? "Pause song" : "Play song"}
                      icon={playing ? <FaPause /> : <FaPlay />}
                      size="sm"
                      variant="ghost"
                      color="white"
                      onClick={() => playTrack(selectedAlbum, song)}
                    />
                  </HStack>
                );
              })}
            </VStack>
          </Box>
        )}

        {/* Streaming links */}
        <VStack spacing={3} pt={6}>
          <Text color="gray.400" fontSize="sm">
            Listen everywhere
          </Text>

          <HStack spacing={3}>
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
                  _hover={{
                    bg: "whiteAlpha.200",
                    transform: "translateY(-2px)",
                  }}
                />
              </Tooltip>
            ))}
          </HStack>
        </VStack>
      </Box>
    </Box>
  );
}
