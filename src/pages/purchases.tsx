import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/router";
import { User } from "firebase/auth";
import { Badge, Box, Button, Flex, Link, Text, VStack } from "@chakra-ui/react";
import { auth } from "../components/googleSignin/config";

type PurchasedBeat = { name: string; url: string };
type Purchase = {
  id: string;
  type: "single" | "bundle";
  itemName: string;
  packageTitle: string;
  createdAt: number;
  beats: PurchasedBeat[];
  unavailable: boolean;
};

export default function Purchases() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [purchases, setPurchases] = useState<Purchase[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((u) => {
      setUser(u);
      if (!u) router.push("/signin");
    });
    return () => unsubscribe();
  }, [router]);

  const loadPurchases = useCallback(async () => {
    if (!user) return;
    setError("");
    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/my-purchases", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      const data = await res.json();
      setPurchases(data.purchases);
    } catch (e) {
      console.error(e);
      setError("We could not load your purchases. Please try again.");
    }
  }, [user]);

  useEffect(() => {
    loadPurchases();
  }, [loadPurchases]);

  return (
    <Flex
      direction="column"
      align="center"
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
        mb={8}
      >
        My Purchases
      </Text>

      <Box w="100%" maxW="800px">
        {error && (
          <VStack spacing={4}>
            <Text>{error}</Text>
            <Button onClick={loadPurchases}>Try again</Button>
          </VStack>
        )}

        {!error && purchases === null && <Text>Loading...</Text>}

        {purchases && purchases.length === 0 && (
          <VStack spacing={4}>
            <Text color="gray.300">You have not bought anything yet.</Text>
            <Button
              bgGradient="linear(to-r, purple.500, pink.500)"
              color="white"
              borderRadius="2xl"
              onClick={() => router.push("/beats")}
            >
              Browse beats
            </Button>
          </VStack>
        )}

        <VStack spacing={5} align="stretch">
          {purchases?.map((p) => (
            <Box key={p.id} bg="whiteAlpha.100" borderRadius="xl" p={5}>
              <Flex justify="space-between" align="center" wrap="wrap" gap={2}>
                <Box>
                  <Text fontSize="xl" fontWeight="bold">
                    {p.itemName}
                  </Text>
                  <Text fontSize="sm" color="gray.400">
                    {p.type === "single"
                      ? `From ${p.packageTitle}`
                      : `${p.beats.length} beats`}
                    {" · "}
                    {new Date(p.createdAt).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </Text>
                </Box>
                <Badge colorScheme={p.type === "bundle" ? "purple" : "pink"}>
                  {p.type === "bundle" ? "Full package" : "Single beat"}
                </Badge>
              </Flex>

              {p.unavailable ? (
                <Text mt={3} color="orange.300" fontSize="sm">
                  This item is no longer available. Reach out and we will sort
                  it out.
                </Text>
              ) : (
                <VStack align="stretch" mt={4} spacing={2}>
                  {p.beats.map((b, i) => (
                    <Flex
                      key={`${p.id}-${i}`}
                      justify="space-between"
                      align="center"
                      bg="blackAlpha.400"
                      borderRadius="md"
                      px={3}
                      py={2}
                    >
                      <Text>{b.name}</Text>
                      <Link href={b.url} download>
                        <Button size="sm" colorScheme="pink" borderRadius="xl">
                          Download
                        </Button>
                      </Link>
                    </Flex>
                  ))}
                </VStack>
              )}
            </Box>
          ))}
        </VStack>
      </Box>
    </Flex>
  );
}