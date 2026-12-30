import { ChakraProvider } from '@chakra-ui/react';
import Navbar from '../components/navBar';
import type { AppProps } from 'next/app';
// import "../Tapes/styles/globals.css";
import { PlayerProvider } from "../components/player/PlayerContext";
import PlayerBar from "../components/player/PlayerBar";
// import "slick-carousel/slick/slick.css";
// import "slick-carousel/slick/slick-theme.css";
import Head from "next/head";

function MyApp({ Component, pageProps }: AppProps) {
  return (
    <ChakraProvider>
      <Head>
      <title>LangsWorld</title>
      <link rel="icon" type="image/png" href="/favicon.png" />
    </Head>
      <PlayerProvider>
        <Navbar /> {/* Navbar will appear on every page */}
        <Component {...pageProps} /> {/* Each page will be rendered here */}
        <PlayerBar /> {/* Persistent bottom player */}
      </PlayerProvider>
    </ChakraProvider>
  );
}

export default MyApp;