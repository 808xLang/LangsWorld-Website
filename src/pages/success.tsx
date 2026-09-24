import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { Box, Button, Text, VStack, Flex, Link } from "@chakra-ui/react";

type SingleResult = {
  type: "single";
  beatName: string;
  beatUrl: string;
};

type BundleResult = {
  type: "bundle";
  packageTitle: string;
  beats: { name: string; url: string }[];
};

export default function Success() {
  const [result, setResult] = useState<SingleResult | BundleResult | null>(null);
  const [status, setStatus] = useState<"loading" | "verified" | "failed">("loading");
  const router = useRouter();
  const { session_id } = router.query;

  useEffect(() => {
    if (!session_id || typeof session_id !== "string") return;

    fetch(`/api/verify-session?session_id=${session_id}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.type === "single" && data.beatUrl) {
          setResult(data);
          setStatus("verified");
        } else if (data.type === "bundle" && data.beats) {
          setResult(data);
          setStatus("verified");
        } else {
          setStatus("failed");
        }
      })
      .catch(() => setStatus("failed"));
  }, [session_id]);

  if (status === "loading") {
    return (
      <Flex minH="100vh" align="center" justify="center" bg="gray.900" color="white">
        <Text fontSize="2xl">Verifying your payment...</Text>
      </Flex>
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
      <VStack spacing={6} textAlign="center" maxW="600px">
        <Text fontSize="4xl" fontWeight="bold" color="pink.400">
          Thank you for your purchase!
        </Text>

        {status === "verified" && result?.type === "single" && (
          <VStack spacing={3}>
            <Text fontSize="xl">Your Purchased Beat:</Text>
            <Text fontWeight="semibold">{result.beatName}</Text>
            <Link href={result.beatUrl} download>
              <Button colorScheme="pink" borderRadius="2xl">
                Download
              </Button>
            </Link>
          </VStack>
        )}

        {status === "verified" && result?.type === "bundle" && (
          <VStack spacing={4} w="100%">
            <Text fontSize="xl">
              You unlocked the full &quot;{result.packageTitle}&quot; package!
            </Text>
            {result.beats.map((beat, index) => (
              <Flex
                key={index}
                w="100%"
                justify="space-between"
                align="center"
                bg="rgba(255,255,255,0.1)"
                borderRadius="lg"
                p={3}
              >
                <Text>{beat.name}</Text>
                <Link href={beat.url} download>
                  <Button size="sm" colorScheme="pink" borderRadius="xl">
                    Download
                  </Button>
                </Link>
              </Flex>
            ))}
          </VStack>
        )}

        {status === "failed" && (
          <Text>
            We couldn&apos;t verify your purchase. If you were charged, contact
            support.
          </Text>
        )}
      </VStack>
    </Flex>
  );
}