import { useCallback, useEffect, useRef, useState } from "react";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  updateDoc,
} from "firebase/firestore";
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytes,
} from "firebase/storage";
import { v4 } from "uuid";
import {
  Badge,
  Box,
  Button,
  Editable,
  EditableInput,
  EditablePreview,
  Flex,
  FormControl,
  FormLabel,
  IconButton,
  Image,
  Input,
  Text,
  VStack,
} from "@chakra-ui/react";
import { FaArrowDown, FaArrowUp, FaTrash } from "react-icons/fa";
import { auth, db, storage } from "../components/googleSignin/config";

const ADMIN_EMAIL = "808xlang@gmail.com";

type Beat = {
  id?: string;
  name: string;
  url: string;
  previewPath?: string;
  fullPath?: string;
  storagePath?: string; // beats uploaded before protected files existed
  peaks?: number[];
};

type PackageDoc = {
  id: string;
  title: string;
  coverUrl: string;
  individualPrice: number;
  bundlePrice: number;
  beats: Beat[];
};

async function removeFile(pathOrUrl?: string) {
  if (!pathOrUrl) return;
  try {
    await deleteObject(ref(storage, pathOrUrl));
  } catch (error) {
    console.warn("Could not delete file:", pathOrUrl, error); // already gone is fine
  }
}

// Read the latest beats from Firestore, change them, and write them back
async function updateBeats(pkgId: string, change: (beats: Beat[]) => Beat[]) {
  const pkgRef = doc(db, "packages", pkgId);
  const snap = await getDoc(pkgRef);
  const current = (snap.data()?.beats ?? []) as Beat[];
  await updateDoc(pkgRef, { beats: change(current) });
}

function PackageCard({
  pkg,
  onChanged,
  setMessage,
}: {
  pkg: PackageDoc;
  onChanged: () => Promise<void>;
  setMessage: (message: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [individual, setIndividual] = useState(String(pkg.individualPrice));
  const [bundle, setBundle] = useState(String(pkg.bundlePrice));
  const coverInput = useRef<HTMLInputElement>(null);

  const run = async (task: () => Promise<void>, success: string) => {
    setBusy(true);
    try {
      await task();
      setMessage(success);
      await onChanged();
    } catch (error) {
      console.error(error);
      setMessage("Something went wrong. Check the console and try again.");
    }
    setBusy(false);
  };

  const savePrices = () => {
    const individualPrice = parseFloat(individual);
    const bundlePrice = parseFloat(bundle);
    if (!(individualPrice >= 0.5) || !(bundlePrice >= 0.5)) {
      setMessage("Prices must be at least $0.50, which is Stripe's minimum.");
      return;
    }
    run(async () => {
      await updateDoc(doc(db, "packages", pkg.id), {
        individualPrice,
        bundlePrice,
      });
    }, `Prices updated for "${pkg.title}".`);
  };

  const changeCover = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // lets you pick the same file again later
    if (!file) return;
    run(async () => {
      const ext = file.name.split(".").pop() || "jpg";
      const newRef = ref(storage, `audio/${pkg.id}/cover-${v4()}.${ext}`);
      await uploadBytes(newRef, file);
      const coverUrl = await getDownloadURL(newRef);
      await updateDoc(doc(db, "packages", pkg.id), { coverUrl });
      await removeFile(pkg.coverUrl); // remove the old cover last
    }, "Cover updated.");
  };

  const renameBeat = (beat: Beat, nextName: string) => {
    const name = nextName.trim();
    if (!beat.id || !name || name === beat.name) return;
    run(
      () =>
        updateBeats(pkg.id, (beats) =>
          beats.map((b) => (b.id === beat.id ? { ...b, name } : b)),
        ),
      `Renamed to "${name}".`,
    );
  };

  const moveBeat = (beat: Beat, direction: -1 | 1) => {
    if (!beat.id) return;
    run(
      () =>
        updateBeats(pkg.id, (beats) => {
          const i = beats.findIndex((b) => b.id === beat.id);
          const j = i + direction;
          if (i < 0 || j < 0 || j >= beats.length) return beats;
          const next = [...beats];
          [next[i], next[j]] = [next[j], next[i]];
          return next;
        }),
      "Order updated.",
    );
  };

  const deleteBeat = (beat: Beat) => {
    if (!beat.id) return;
    const ok = window.confirm(
      `Delete "${beat.name}"? Anyone who already bought it will lose their download link.`,
    );
    if (!ok) return;
    run(async () => {
      // Firestore first, so a failed file delete can never leave a broken beat in the store
      await updateBeats(pkg.id, (beats) =>
        beats.filter((b) => b.id !== beat.id),
      );
      await Promise.all([
        removeFile(beat.previewPath),
        removeFile(beat.fullPath),
        removeFile(beat.storagePath),
      ]);
    }, `Deleted "${beat.name}".`);
  };

  const deletePackage = () => {
    const ok = window.confirm(
      `Delete the whole package "${pkg.title}" and its ${pkg.beats.length} beats? This cannot be undone, and anyone who already bought from it will lose their download links.`,
    );
    if (!ok) return;
    run(async () => {
      const pkgRef = doc(db, "packages", pkg.id);
      const snap = await getDoc(pkgRef);
      const beats = (snap.data()?.beats ?? []) as Beat[];
      await deleteDoc(pkgRef);
      await Promise.all([
        removeFile(pkg.coverUrl),
        ...beats.flatMap((b) => [
          removeFile(b.previewPath),
          removeFile(b.fullPath),
          removeFile(b.storagePath),
        ]),
      ]);
    }, `Deleted package "${pkg.title}".`);
  };

  const savings =
    (parseFloat(individual) || 0) * pkg.beats.length - (parseFloat(bundle) || 0);

  return (
    <Box bg="whiteAlpha.100" borderRadius="xl" p={5}>
      <Flex gap={4} align="center" wrap="wrap">
        <Image
          src={pkg.coverUrl}
          alt={`${pkg.title} cover`}
          boxSize="96px"
          objectFit="cover"
          borderRadius="lg"
        />
        <Box flex="1" minW="160px">
          <Text fontSize="2xl" fontWeight="bold">
            {pkg.title}
          </Text>
          <Text color="gray.400" fontSize="sm">
            {pkg.beats.length} {pkg.beats.length === 1 ? "beat" : "beats"}
          </Text>
        </Box>
        <input
          ref={coverInput}
          type="file"
          accept="image/*"
          hidden
          onChange={changeCover}
        />
        <Button
          size="sm"
          onClick={() => coverInput.current?.click()}
          isDisabled={busy}
        >
          Change cover
        </Button>
        <Button
          size="sm"
          colorScheme="red"
          variant="outline"
          onClick={deletePackage}
          isDisabled={busy}
        >
          Delete package
        </Button>
      </Flex>

      <Flex gap={4} mt={5} align="flex-end" wrap="wrap">
        <FormControl w="170px">
          <FormLabel fontSize="sm">Single beat price ($)</FormLabel>
          <Input
            size="sm"
            type="number"
            step="0.01"
            value={individual}
            onChange={(e) => setIndividual(e.target.value)}
          />
        </FormControl>
        <FormControl w="170px">
          <FormLabel fontSize="sm">Full package price ($)</FormLabel>
          <Input
            size="sm"
            type="number"
            step="0.01"
            value={bundle}
            onChange={(e) => setBundle(e.target.value)}
          />
        </FormControl>
        <Button
          size="sm"
          colorScheme="pink"
          onClick={savePrices}
          isDisabled={busy}
        >
          Save prices
        </Button>
        {pkg.beats.length > 0 &&
          (savings > 0 ? (
            <Badge colorScheme="green">
              Bundle saves buyers ${savings.toFixed(2)}
            </Badge>
          ) : (
            <Badge colorScheme="orange">
              Bundle costs as much as buying every beat separately
            </Badge>
          ))}
      </Flex>

      <Text color="gray.400" fontSize="sm" mt={5} mb={2}>
        Click a beat name to rename it.
      </Text>
      <VStack align="stretch" spacing={2}>
        {pkg.beats.length === 0 && (
          <Text color="gray.400" fontSize="sm">
            No beats yet. Add some on the upload page.
          </Text>
        )}
        {pkg.beats.map((beat, index) => (
          <Flex
            key={beat.id ?? `old-${index}`}
            align="center"
            gap={2}
            bg="blackAlpha.400"
            borderRadius="md"
            px={3}
            py={2}
          >
            <Text color="gray.500" w="24px">
              {index + 1}
            </Text>
            <Box flex="1">
              {beat.id ? (
                <Editable
                  defaultValue={beat.name}
                  onSubmit={(value) => renameBeat(beat, value)}
                  isDisabled={busy}
                >
                  <EditablePreview cursor="text" />
                  <EditableInput />
                </Editable>
              ) : (
                <Text>
                  {beat.name} <Badge ml={2}>old upload</Badge>
                </Text>
              )}
            </Box>
            <IconButton
              aria-label={`Move ${beat.name} up`}
              icon={<FaArrowUp />}
              size="sm"
              variant="ghost"
              isDisabled={busy || !beat.id || index === 0}
              onClick={() => moveBeat(beat, -1)}
            />
            <IconButton
              aria-label={`Move ${beat.name} down`}
              icon={<FaArrowDown />}
              size="sm"
              variant="ghost"
              isDisabled={busy || !beat.id || index === pkg.beats.length - 1}
              onClick={() => moveBeat(beat, 1)}
            />
            <IconButton
              aria-label={`Delete ${beat.name}`}
              icon={<FaTrash />}
              size="sm"
              variant="ghost"
              colorScheme="red"
              isDisabled={busy || !beat.id}
              onClick={() => deleteBeat(beat)}
            />
          </Flex>
        ))}
      </VStack>
    </Box>
  );
}

export default function ManageBeats() {
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [packages, setPackages] = useState<PackageDoc[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setIsAdmin(user?.email === ADMIN_EMAIL);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const loadPackages = useCallback(async () => {
    try {
      const snapshot = await getDocs(collection(db, "packages"));
      setPackages(
        snapshot.docs.map((d) => ({ id: d.id, ...d.data() })) as PackageDoc[],
      );
    } catch (error) {
      console.error("Error loading packages:", error);
      setMessage("Could not load packages.");
    }
  }, []);

  useEffect(() => {
    if (isAdmin) loadPackages();
  }, [isAdmin, loadPackages]);

  if (!authReady) {
    return <Text p={6}>Loading...</Text>;
  }
  if (!isAdmin) {
    return (
      <Text p={6}>
        Access denied: You do not have permission to manage beats.
      </Text>
    );
  }

  return (
    <Box bg="gray.900" color="white" minH="100vh" p={6}>
      <Box maxW="900px" mx="auto">
        <Text fontSize="3xl" fontWeight="bold" mb={4}>
          Manage Beats
        </Text>
        {message && (
          <Text mb={4} color="pink.300">
            {message}
          </Text>
        )}
        <VStack spacing={8} align="stretch">
          {packages.map((pkg) => (
            <PackageCard
              key={pkg.id}
              pkg={pkg}
              onChanged={loadPackages}
              setMessage={setMessage}
            />
          ))}
          {packages.length === 0 && (
            <Text color="gray.400">
              No packages yet. Create one on the upload page.
            </Text>
          )}
        </VStack>
      </Box>
    </Box>
  );
}