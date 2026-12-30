
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { auth, db } from "../components/googleSignin/config";
import { collection, getDocs } from "firebase/firestore";
import { FiShoppingCart } from "react-icons/fi";
import { usePlayer } from "../components/player/PlayerContext";
import { FaPlay, FaPause } from "react-icons/fa";
import { User } from "firebase/auth";

import {
  Box,
  Button,
  Grid,
  Text,
  VStack,
  Flex,
  Icon,
  Image,
  Container,
} from "@chakra-ui/react";

type Beat = {
  id: string;
  name: string;
  url: string;
  storagePath: string;
  peaks?: number[];
};

type PackageType = {
  id: string;
  title: string;
  coverUrl: string;
  individualPrice: number;
  bundlePrice: number;
  beats: Beat[];
};

export default function ViewBeats() {
  const [packages, setPackages] = useState<PackageType[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const router = useRouter();
  const { play, track, isPlaying } = usePlayer();
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
const [expandedPackage, setExpandedPackage] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((currentUser) => {
      setUser(currentUser);

      if (!currentUser) {
        router.push("/signin");
      }
    });

    return () => unsubscribe();
  }, [router]);

  useEffect(() => {
    if (!user) return;

    const fetchPackages = async () => {
      try {
        const snapshot = await getDocs(collection(db, "packages"));

        const data = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        })) as PackageType[];

        setPackages(data);
      } catch (error) {
        console.error("Error fetching packages:", error);
      }
    };

    fetchPackages();
  }, [user]);

  const handlePurchase = async (packageId: string, beatId?: string) => {
    if (!user) {
      alert("Please log in to buy beats!");
      return;
    }

    if (loadingKey) return;

    setLoadingKey(`${packageId}-${beatId ?? "bundle"}`);

    try {
      const token = await user.getIdToken();

      const response = await fetch("/api/checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ packageId, beatId }),
      });

      const data = await response.json();

      if (data.url) {
        window.location.href = data.url;
        return;
      }

      console.error("Failed to get Stripe URL:", data);
      alert("Error processing your purchase. Please try again.");
    } catch (error) {
      console.error("Checkout request failed:", error);
      alert("Error processing your purchase. Please try again.");
    }

    setLoadingKey(null);
  };

const playAll = (pkg: PackageType) => {
  if (!pkg.beats.length) return;

  const firstBeat = pkg.beats[0];
  const trackId = `${pkg.id}-0`;

  play({
    id: trackId,
    title: firstBeat.name,
    url: firstBeat.url,
    cover: pkg.coverUrl,
    peaks: firstBeat.peaks,
  });
};

  if (user === null) {
    return (
      <Flex
        minH="100vh"
        align="center"
        justify="center"
        bg="#050505"
        color="white"
      >
        <Text fontSize="lg">Loading Beats...</Text>
      </Flex>
    );
  }

  return (
    <Box
      minH="100vh"
      bgGradient="linear(to-br, rgba(15, 23, 42, 1), #050505, rgba(15, 23, 42, 1))"
      color="white"
      py={{ base: 8, md: 14 }}
      px={{ base: 3, sm: 5, md: 8 }}
    >
      <Container maxW="7xl">
        {/* Page Heading */}
        {/* <Text
          fontSize={{ base: "3xl", sm: "4xl", md: "5xl" }}
          fontWeight="bold"
          bgGradient="linear(to-r, purple.400, pink.400)"
          bgClip="text"
          textAlign="center"
          mb={{ base: 8, md: 12 }}
        >
          Beats
        </Text> */}

        
<VStack spacing={{ base: 6, md: 12 }} w="100%">
  {packages.map((pkg) => (
    <Box
      key={pkg.id}
      w="100%"
      bg="rgba(255,255,255,0.06)"
      backdropFilter="blur(12px)"
      border="1px solid"
      borderColor="whiteAlpha.200"
      borderRadius="2xl"
      overflow="hidden"
      boxShadow="lg"
    >
      

{/* PACKAGE HEADER */}
<Flex
  direction="row"
  align="center"
  gap={3}
  p={{ base: 3, md: 5 }}
  bg="whiteAlpha.100"
>
  <Image
    src={pkg.coverUrl}
    alt={`${pkg.title} cover`}
    boxSize={{ base: "65px", md: "100px" }}
    objectFit="cover"
    borderRadius="lg"
    flexShrink={0}
  />

  <Box flex="1" minW={0}>
    <Text
      fontSize={{ base: "md", md: "2xl" }}
      fontWeight="bold"
      noOfLines={2}
    >
      {pkg.title}
    </Text>

    <Text color="gray.400" fontSize="xs">
      {pkg.beats.length} beats available
    </Text>
  </Box>

  <VStack spacing={2}>
    <Button
      size="sm"
      colorScheme="pink"
      variant="outline"
      leftIcon={<FaPlay />}
      onClick={() => playAll(pkg)}
    >
      Play All
    </Button>

    <Button
      size="sm"
      bgGradient="linear(to-r, purple.500, pink.500)"
      color="white"
      onClick={() => handlePurchase(pkg.id)}
      isLoading={loadingKey === `${pkg.id}-bundle`}
      isDisabled={loadingKey !== null}
    >
      Buy All
    </Button>
  </VStack>
</Flex>

{/* EXPAND / COLLAPSE */}
<Button
  w="100%"
  variant="ghost"
  color="purple.300"
  borderRadius="none"
  onClick={() =>
    setExpandedPackage(
      expandedPackage === pkg.id ? null : pkg.id
    )
  }
>
  {expandedPackage === pkg.id ? "Hide Beats ▲" : "View Beats ▼"}
</Button>

{/* INDIVIDUAL BEATS */}
{expandedPackage === pkg.id && (
  <Grid
    templateColumns={{
      base: "1fr",
      lg: "repeat(2, minmax(0, 1fr))",
    }}
    gap={3}
    p={3}
  >
    {pkg.beats.map((beat, index) => {
      const trackId = `${pkg.id}-${index}`;
      const isCurrent = track?.id === trackId;
      const isThisPlaying = isCurrent && isPlaying;

      return (
        <Box
          key={beat.id || index}
          bg="whiteAlpha.100"
          borderRadius="lg"
          p={3}
        >
          <Text fontWeight="semibold" mb={3}>
            {beat.name}
          </Text>

          <Flex gap={2}>
            <Button
              flex="1"
              minH="44px"
              size="sm"
              variant="outline"
              colorScheme="pink"
              leftIcon={isThisPlaying ? <FaPause /> : <FaPlay />}
              onClick={() =>
                play({
                  id: trackId,
                  title: beat.name,
                  url: beat.url,
                  cover: pkg.coverUrl,
                  peaks: beat.peaks,
                })
              }
            >
              {isThisPlaying ? "Pause" : "Play"}
            </Button>

            <Button
              flex="1"
              minH="44px"
              size="sm"
              colorScheme="purple"
              onClick={() => handlePurchase(pkg.id, beat.id)}
              isLoading={loadingKey === `${pkg.id}-${beat.id}`}
              isDisabled={loadingKey !== null}
            >
              Buy ${pkg.individualPrice.toFixed(2)}
            </Button>
          </Flex>
        </Box>
      );
    })}
  </Grid>
)}

    </Box>
  ))}
</VStack>

      </Container>
    </Box>
  );
}
