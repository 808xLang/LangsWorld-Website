import Link from "next/link";
import React from "react";
import {
  Box,
  Container,
  Text,
  Stack,
  SimpleGrid,
  Image,
  Heading,
  Button,
} from "@chakra-ui/react";
import { projects } from "../data/projects";

export default function AboutPage() {
  return (
    
<Box
  minH="100vh"
  w="100%"
  bg="#050505"
  bgGradient="linear(to-br, rgba(15, 23, 42, 1), #050505, rgba(15, 23, 42, 1))"
  py={{ base: 12, md: 20 }}
  px={{ base: 4, md: 8 }}
>

      <Container maxW="7xl">
        <Stack
          spacing={{ base: 8, md: 12 }}
          align="center"
          textAlign="center"
        >
          {/* Welcome Section */}
          <Box w="100%" pt={{ base: 4, md: 8 }} display={{ base: "block", md: "none" }}>
            <Text
              fontSize={{ base: "3xl", sm: "4xl", md: "5xl" }}
              fontWeight="bold"
              bgGradient="linear(to-r, purple.400, pink.400)"
              bgClip="text"
              lineHeight="1.2"
              transition="transform 0.3s"
              _hover={{ transform: "scale(1.03)" }}
            >
              Welcome to LangsWorld
            </Text>
          </Box>

          {/* Projects Section */}
          <SimpleGrid
            columns={{ base: 1, sm: 2, lg: 3 }}
            spacing={{ base: 6, md: 8 }}
            w="100%"
            mt={{ base: 4, md: 8 }}
            alignItems="stretch"
          >
            {projects.map((project) => (
              <Box
                key={project.title}
                bg="gray.800"
                borderRadius="xl"
                overflow="hidden"
                boxShadow="lg"
                display="flex"
                flexDirection="column"
                transition="all 0.3s ease"
                _hover={{
                  transform: "translateY(-6px)",
                  boxShadow: "2xl",
                }}
              >
                <Image
                  src={project.image}
                  alt={project.title}
                  h={{ base: "200px", md: "220px" }}
                  w="100%"
                  objectFit="cover"
                />

                <Stack
                  p={{ base: 5, md: 6 }}
                  spacing={4}
                  flex="1"
                  align="center"
                >
                  <Heading size="md" color="white">
                    {project.title}
                  </Heading>

                  

                  <Link href={project.route || "#"} passHref>
                    <Button
                      colorScheme="purple"
                      mt="auto"
                      w="100%"
                    >
                      Explore
                    </Button>
                  </Link>
                </Stack>
              </Box>
            ))}
          </SimpleGrid>
        </Stack>
      </Container>
    </Box>
  );
}
