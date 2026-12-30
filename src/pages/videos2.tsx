
import {
  Box,
  Container,
  Heading,
  Text,
  VStack,
  Button,
} from "@chakra-ui/react";
import Link from "next/link";

export default function VideosPage() {
  return (
    <Box
      minH="100vh"
      bgGradient="linear(to-br, rgba(15, 23, 42, 1), #050505, rgba(15, 23, 42, 1))"
      color="white"
      display="flex"
      alignItems="center"
      justifyContent="center"
      px={4}
    >
      <Container maxW="container.md">
        <VStack spacing={6} textAlign="center">
          <Heading
            fontSize={{ base: "3xl", md: "5xl" }}
            bgGradient="linear(to-r, purple.400, pink.400)"
            bgClip="text"
          >
            Videos
          </Heading>

          <Text fontSize={{ base: "lg", md: "2xl" }} color="gray.300">
            Under Construction
          </Text>

          <Text color="gray.400">
            Its on the way bra I kno.
            Check back soon!
          </Text>

          <Button
            as={Link}
            href="/"
            colorScheme="purple"
            size="lg"
          >
            Back to LangsWorld
          </Button>
        </VStack>
      </Container>
    </Box>
  );
}
