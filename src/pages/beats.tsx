import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/router";
import { auth, db } from "../components/googleSignin/config";
import { collection, getDocs } from "firebase/firestore";
import { FiShoppingCart } from "react-icons/fi";

import {
  Box,
  Button,
  Grid,
  Text,
  VStack,
  Flex,
  Icon,
  Image,
  Badge,
} from "@chakra-ui/react";
import { User } from "firebase/auth";

type Beat = { name: string; url: string; storagePath: string };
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
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setUser(user);
      if (!user) {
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

  const handlePlay = (event: React.SyntheticEvent<HTMLAudioElement>) => {
    if (currentAudioRef.current && currentAudioRef.current !== event.target) {
      currentAudioRef.current.pause();
      currentAudioRef.current.currentTime = 0;
    }
    currentAudioRef.current = event.target as HTMLAudioElement;
  };

  // beatIndex omitted = buying the full package at bundle price
  const handlePurchase = async (packageId: string, beatIndex?: number) => {
    if (!user) {
      alert("Please log in to buy beats!");
      return;
    }

    const response = await fetch("/api/checkout-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ packageId, beatIndex, userEmail: user.email }),
    });

    const data = await response.json();
    if (data.url) {
      window.location.href = data.url;
    } else {
      console.error("Failed to get Stripe URL:", data);
      alert("Error processing your purchase. Please try again.");
    }
  };

  if (user === null) {
    return (
      <div>
        <h1>Loading...</h1>
      </div>
    );
  }

  return (
    <Flex
      direction="column"
      align="center"
      justify="center"
      minH="100vh"
      bg="gray.900"
      color="white"
      p={6}
    >
      <Text
        fontSize="5xl"
        fontWeight="bold"
        bgGradient="linear(to-r, purple.400, pink.400)"
        bgClip="text"
        textAlign="center"
        mb={10}
      >
        Beat Gallery
      </Text>

      <VStack spacing={16} w="100%" maxW="1200px">
        {packages.map((pkg) => (
          <Box key={pkg.id} w="100%">
            <Flex align="center" mb={4} gap={4}>
              <Image
                src={pkg.coverUrl}
                alt={`${pkg.title} cover`}
                boxSize="80px"
                objectFit="cover"
                borderRadius="lg"
              />
              <Box>
                <Text fontSize="2xl" fontWeight="bold">
                  {pkg.title}
                </Text>
                <Badge colorScheme="pink">
                  Buy all {pkg.beats.length} for ${pkg.bundlePrice.toFixed(2)}{" "}
                  (save ${(pkg.individualPrice * pkg.beats.length - pkg.bundlePrice).toFixed(2)})
                </Badge>
              </Box>
              <Button
                ml="auto"
                bgGradient="linear(to-r, purple.500, pink.500)"
                color="white"
                borderRadius="2xl"
                onClick={() => handlePurchase(pkg.id)}
              >
                Buy Full Package ${pkg.bundlePrice.toFixed(2)}
              </Button>
            </Flex>

            <Grid
              templateColumns={{
                base: "1fr",
                md: "repeat(2, 1fr)",
                lg: "repeat(3, 1fr)",
              }}
              gap={6}
            >
              {pkg.beats.map((beat, index) => (
                <Box
                  key={index}
                  bg="rgba(255, 255, 255, 0.1)"
                  backdropFilter="blur(10px)"
                  borderRadius="15px"
                  boxShadow="0 4px 30px rgba(0, 0, 0, 0.1)"
                  p={6}
                  transition="all 0.3s"
                  _hover={{
                    transform: "scale(1.05)",
                    boxShadow: "0px 4px 20px rgba(255, 255, 255, 0.2)",
                  }}
                >
                  <VStack spacing={3} align="center">
                    <Text fontSize="xl" fontWeight="semibold">
                      {beat.name}
                    </Text>

                    <audio
                      controls
                      onPlay={handlePlay}
                      controlsList="nodownload"
                      onContextMenu={(e) => e.preventDefault()}
                      style={{
                        width: "100%",
                        filter: "drop-shadow(2px 4px 6px black)",
                        borderRadius: "10px",
                      }}
                    >
                      <source src={beat.url} type="audio/mp3" />
                    </audio>

                    <Button
                      leftIcon={<Icon as={FiShoppingCart} boxSize={5} />}
                      onClick={() => handlePurchase(pkg.id, index)}
                      bgGradient="linear(to-r, purple.500, pink.500)"
                      color="white"
                      _hover={{
                        bgGradient: "linear(to-r, pink.400, purple.400)",
                        transform: "scale(1.05)",
                        boxShadow: "xl",
                      }}
                      size="lg"
                      width="full"
                      borderRadius="2xl"
                    >
                      Buy Now ${pkg.individualPrice.toFixed(2)}
                    </Button>
                  </VStack>
                </Box>
              ))}
            </Grid>
          </Box>
        ))}
      </VStack>
    </Flex>
  );
}