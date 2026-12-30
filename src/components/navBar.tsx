
import { useEffect, useState, ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { auth } from "../components/googleSignin/config";
import { User } from "firebase/auth";

import {
  Box,
  Flex,
  Text,
  IconButton,
  Button,
  Stack,
  Image,
  useDisclosure,
  useColorModeValue,
  Drawer,
  DrawerBody,
  DrawerHeader,
  DrawerOverlay,
  DrawerContent,
  DrawerCloseButton,
} from "@chakra-ui/react";

import {
  HamburgerIcon,
  CloseIcon,
} from "@chakra-ui/icons";

interface NavItem {
  label: string | ReactNode;
  href?: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "Beats",
    href: "/beats",
  },
  {
    label: "Radio",
    href: "/tapes",
  },
  {
    label: "Videos",
    href: "/videos2",
  },
];

export default function WithSubnavigation() {
  // Independent drawer controls
  const mobileNav = useDisclosure();
  const profileDrawer = useDisclosure();

  const [user, setUser] = useState<User | null>(null);
  const router = useRouter();

  const bgColor = useColorModeValue(
    "linear-gradient(90deg, rgba(15, 23, 42, 1), #050505 100%)",
    "gray.800"
  );

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((currentUser) => {
      setUser(currentUser);
    });

    return () => unsubscribe();
  }, []);

  const handleSignOut = async () => {
    try {
      await auth.signOut();
      profileDrawer.onClose();
      router.push("/");
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  return (
    <Box>
      {/* MAIN NAVBAR */}
      <Flex
        as="nav"
        position="fixed"
        top="0"
        left="0"
        right="0"
        zIndex={1000}
        bg={bgColor}
        boxShadow="md"
        py={2}
        px={{ base: 3, md: 6 }}
        align="center"
        justify="space-between"
        minH="80px"
        w="100%"
      >
        {/* MOBILE HAMBURGER */}
        <Flex display={{ base: "flex", md: "none" }}>
          <IconButton
            onClick={mobileNav.onToggle}
            icon={
              mobileNav.isOpen ? (
                <CloseIcon w={4} h={4} />
              ) : (
                <HamburgerIcon w={5} h={5} />
              )
            }
            variant="ghost"
            color="white"
            aria-label="Toggle Navigation"
            _hover={{
              bg: "whiteAlpha.200",
              color: "pink.300",
            }}
          />
        </Flex>

        {/* LOGO AND DESKTOP NAVIGATION */}
        <Flex
          flex="1"
          justify={{ base: "center", md: "flex-start" }}
          align="center"
          gap={{ base: 2, md: 8 }}
        >
          <Link href="/" passHref>
            <Image
              boxSize={{ base: "90px", md: "120px" }}
              borderRadius="full"
              objectFit="cover"
              src="/Logo.png"
              alt="LangsWorld"
              cursor="pointer"
              border="2px solid white"
              shadow="lg"
              transition="0.3s ease"
              _hover={{
                transform: "scale(1.05)",
              }}
            />
          </Link>

          <Flex display={{ base: "none", md: "flex" }}>
            <DesktopNav />
          </Flex>
        </Flex>

        {/* USER PROFILE OR SIGN IN */}
        <Flex align="center" justify="flex-end">
          {user ? (
            <Image
              src={user.photoURL || ""}
              boxSize={{ base: "40px", md: "50px" }}
              borderRadius="full"
              objectFit="cover"
              alt={user.displayName || "User Avatar"}
              cursor="pointer"
              border="2px solid"
              borderColor="purple.400"
              onClick={profileDrawer.onToggle}
              transition="0.2s"
              _hover={{
                transform: "scale(1.08)",
                borderColor: "pink.400",
              }}
            />
          ) : (
            <Button
              as={Link}
              href="/signin"
              fontSize={{ base: "xs", md: "sm" }}
              fontWeight={600}
              color="white"
              bg="purple.600"
              size="sm"
              _hover={{
                bg: "pink.400",
              }}
            >
              Sign In
            </Button>
          )}
        </Flex>
      </Flex>

      {/* LEFT-SIDE MOBILE NAVIGATION DRAWER */}
      <Drawer
        isOpen={mobileNav.isOpen}
        placement="left"
        onClose={mobileNav.onClose}
        size="xs"
      >
        <DrawerOverlay />

        <DrawerContent
          bgGradient="linear(to-br, #0f172a, #050505)"
          color="white"
          borderRight="1px solid"
          borderColor="whiteAlpha.200"
        >
          <DrawerCloseButton color="white" size="lg" mt={2} />

          <DrawerHeader
            borderBottom="1px solid"
            borderColor="whiteAlpha.200"
            py={6}
          >
            <Text
              fontSize="2xl"
              fontWeight="bold"
              bgGradient="linear(to-r, purple.400, pink.400)"
              bgClip="text"
            >
              LangsWorld
            </Text>

            <Text fontSize="xs" color="gray.400" mt={1}>
              Explore the world of 808Lang
            </Text>
          </DrawerHeader>

          <DrawerBody pt={6}>
            <Stack spacing={3}>
              {NAV_ITEMS.map((navItem) => (
                <Button
                  key={navItem.href}
                  as={Link}
                  href={navItem.href ?? "/"}
                  onClick={mobileNav.onClose}
                  variant="ghost"
                  color="white"
                  justifyContent="flex-start"
                  fontSize="lg"
                  fontWeight="semibold"
                  minH="54px"
                  px={4}
                  borderRadius="lg"
                  _hover={{
                    bg: "whiteAlpha.100",
                    color: "pink.300",
                    transform: "translateX(5px)",
                  }}
                >
                  {navItem.label}
                </Button>
              ))}
            </Stack>
          </DrawerBody>
        </DrawerContent>
      </Drawer>

      {/* RIGHT-SIDE PROFILE DRAWER */}
      {user && (
        <Drawer
          isOpen={profileDrawer.isOpen}
          placement="right"
          onClose={profileDrawer.onClose}
          size="xs"
        >
          <DrawerOverlay />

          <DrawerContent
            bgGradient="linear(to-br, #0f172a, #050505)"
            color="white"
            borderLeft="1px solid"
            borderColor="whiteAlpha.200"
          >
            <DrawerCloseButton color="white" />

            <DrawerHeader
              borderBottom="1px solid"
              borderColor="whiteAlpha.200"
              textAlign="center"
              py={8}
            >
              <Image
                src={user.photoURL || ""}
                alt={user.displayName || "User Avatar"}
                boxSize="90px"
                borderRadius="full"
                objectFit="cover"
                mx="auto"
                mb={3}
                border="2px solid"
                borderColor="purple.400"
              />

              <Text fontSize="lg" fontWeight="bold">
                {user.displayName || "Welcome"}
              </Text>

              <Text fontSize="sm" color="gray.400" fontWeight="normal">
                {user.email}
              </Text>
            </DrawerHeader>

            <DrawerBody pt={6}>
              <Stack spacing={4}>
                <Button
                  as={Link}
                  href="/purchases"
                  onClick={profileDrawer.onClose}
                  variant="ghost"
                  color="white"
                  justifyContent="flex-start"
                  minH="55px"
                  fontSize="md"
                  _hover={{
                    bg: "whiteAlpha.100",
                    color: "pink.300",
                  }}
                >
                  My Profile / Manage Purchases
                </Button>

                <Button
                  variant="ghost"
                  color="red.300"
                  justifyContent="flex-start"
                  minH="55px"
                  fontSize="md"
                  onClick={handleSignOut}
                  _hover={{
                    bg: "red.900",
                    color: "white",
                  }}
                >
                  Sign Out
                </Button>
              </Stack>
            </DrawerBody>
          </DrawerContent>
        </Drawer>
      )}

      {/* SPACING BELOW FIXED NAVBAR */}
      <Box h="100px" />
    </Box>
  );
}

// DESKTOP NAVIGATION
const DesktopNav = () => {
  return (
    <Stack
      direction="row"
      spacing={6}
      align="center"
      px={6}
      py={3}
      bg="rgba(255, 255, 255, 0.1)"
      backdropFilter="blur(10px)"
      borderRadius="xl"
      boxShadow="lg"
    >
      {NAV_ITEMS.map((navItem) => (
        <Button
          key={navItem.href}
          as={Link}
          href={navItem.href ?? "/"}
          variant="ghost"
          fontSize="lg"
          fontWeight="bold"
          color="purple.300"
          _hover={{
            textDecoration: "none",
            color: "pink.300",
            bg: "whiteAlpha.100",
            transform: "scale(1.05)",
            transition: "all 0.2s ease-in-out",
          }}
        >
          {navItem.label}
        </Button>
      ))}
    </Stack>
  );
};
