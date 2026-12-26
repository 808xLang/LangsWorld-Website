import { useCallback, useEffect, useState } from "react";
import { getAuth, User } from "firebase/auth";
import { storage, db } from "../components/googleSignin/config";
import { ref, uploadBytes, listAll, getDownloadURL } from "firebase/storage";
import {
  doc,
  setDoc,
  arrayUnion,
  updateDoc,
  collection,
  getDocs,
} from "firebase/firestore";
import { v4 } from "uuid";

import { Box, Button, MenuButton, Text } from "@chakra-ui/react";

export default function UploadBeat() {
  const [audioUpload, setAudioUpload] = useState<File | null>(null);
  const [beatName, setBeatName] = useState(""); // state for beat name
  const [tapeName, setTapeName] = useState(""); // state for Tape name
  const [message, setMessage] = useState("");
  const [audioList, setAudioList] = useState<string[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);

  const [coverUpload, setCoverUpload] = useState<File | null>(null);
  const [individualPrice, setIndividualPrice] = useState("");
  const [bundlePrice, setBundlePrice] = useState("");

  const [existingPackages, setExistingPackages] = useState<string[]>([]);
  const [isNewPackage, setIsNewPackage] = useState(false);

  const auth = getAuth();
  // const audioListRef = ref(storage, "audio/");

  useEffect(() => {
    const checkAdmin = async (user: User | null) => {
      //fix!!!
      if (user && user.email === "808xlang@gmail.com") {
        setIsAdmin(true);
      } else {
        setIsAdmin(false);
      }
    };

    auth.onAuthStateChanged((user) => {
      checkAdmin(user);
    });
  }, [auth]);

  const uploadAudio = async () => {
    const user = getAuth().currentUser;

    if (!user) {
      setMessage("You must be logged in to upload a beat.");
      return;
    }

    if (!audioUpload || !beatName.trim() || !tapeName.trim()) {
      setMessage("Please enter a tape name, beat name, and select a file.");
      return;
    }
    if (isNewPackage) {
      setMessage(
        "Please create the package first before uploading beats to it.",
      );
      return;
    }

    try {
      // Waveform first, so a decode problem can't leave an orphan file in Storage.
      // If it fails, the beat still uploads and the player shows flat bars.
      let peaks: number[] = [];
      try {
        peaks = await computePeaks(audioUpload);
      } catch (e) {
        console.warn("Could not compute waveform:", e);
      }
      const beatId = v4();
      const audioRef = ref(
        storage,
        `audio/${tapeName}/${beatName}-${beatId}.mp3`,
      );
      await uploadBytes(audioRef, audioUpload);
      const beatUrl = await getDownloadURL(audioRef);
      

      await updateDoc(doc(db, "packages", tapeName), {
    beats: arrayUnion({
      id: beatId,
      name: beatName,
      url: beatUrl,
      storagePath: audioRef.fullPath,
      peaks,
    }),
  });

      setMessage(`Beat "${beatName}" uploaded to package "${tapeName}"!`);
      setBeatName("");
      setAudioUpload(null);
      // tapeName is no longer cleared, so you can upload the next beat
      // into the same package without re-selecting it
    } catch (error) {
      console.error("Error uploading beat:", error);
      setMessage("Error uploading file. Please try again.");
    }
  };
  async function computePeaks(file: File, bars = 80): Promise<number[]> {
    const audioCtx = new AudioContext();
    const audioBuffer = await audioCtx.decodeAudioData(
      await file.arrayBuffer(),
    );
    const channel = audioBuffer.getChannelData(0);
    const blockSize = Math.floor(channel.length / bars);

    const peaks: number[] = [];
    for (let i = 0; i < bars; i++) {
      let max = 0;
      for (let j = 0; j < blockSize; j++) {
        const v = Math.abs(channel[i * blockSize + j]);
        if (v > max) max = v;
      }
      peaks.push(max);
    }
    await audioCtx.close();

    const top = Math.max(...peaks) || 1;
    return peaks.map((p) => Number((p / top).toFixed(2)));
  }
  const createPackage = async () => {
  const newPackageName = tapeName.trim();

  if (!coverUpload || !newPackageName || !individualPrice || !bundlePrice) {
    setMessage("Please enter a package name, cover image, and both prices.");
    return;
  }
  if (existingPackages.includes(newPackageName)) {
    setMessage(`A package named "${newPackageName}" already exists.`);
    return;
  }

  try {
    const coverRef = ref(storage, `audio/${newPackageName}/cover-${v4()}.jpg`);
    await uploadBytes(coverRef, coverUpload);
    const coverUrl = await getDownloadURL(coverRef);

    await setDoc(doc(collection(db, "packages"), newPackageName), {
      title: newPackageName,
      coverUrl,
      individualPrice: parseFloat(individualPrice),
      bundlePrice: parseFloat(bundlePrice),
      beats: [],
    });

    setMessage(`Package "${newPackageName}" created!`);
    setCoverUpload(null);
    setIndividualPrice("");
    setBundlePrice("");

    await fetchPackages();
    setIsNewPackage(false);
    setTapeName(newPackageName);
  } catch (error) {
    console.error("Error creating package:", error);
    setMessage("Error creating package. Please try again.");
  }
};
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setAudioUpload(event.target.files ? event.target.files[0] : null);
  };

  const fetchPackages = useCallback(async () => {
  try {
    const snapshot = await getDocs(collection(db, "packages"));
    setExistingPackages(snapshot.docs.map((d) => d.id));
  } catch (error) {
    console.error("Error fetching packages:", error);
  }
}, []);

useEffect(() => {
  fetchPackages();
}, [fetchPackages]);

  // useEffect(() => {
  //   listAll(audioListRef)
  //     .then((response) => {
  //       response.items.forEach((item) => {
  //         getDownloadURL(item).then((url) => {
  //           setAudioList((prev) => [...prev, url]);
  //         });
  //       });
  //     })
  //     .catch((error) => {
  //       console.error("Error listing files:", error);
  //       setMessage("Could not load files. Please check permissions.");
  //     });
  // }, []); // This empty dependency array makes it so it runs the code then hits the array

  if (!isAdmin) {
    return <p>Access denied: You do not have permission to upload files.</p>;
  }

  return (
    <Box p={6}>
      <Text fontWeight="bold" mb={2}>
        Select Package
      </Text>
      <select
        value={isNewPackage ? "new" : tapeName}
        onChange={(e) => {
          if (e.target.value === "new") {
            setIsNewPackage(true);
            setTapeName("");
          } else {
            setIsNewPackage(false);
            setTapeName(e.target.value);
          }
        }}
      >
        <option value="">-- Select a package --</option>
        {existingPackages.map((pkg, index) => (
          <option key={index} value={pkg}>
            {pkg}
          </option>
        ))}
        <option value="new">+ Create New Package</option>
      </select>

      {isNewPackage && (
        <>
          <input
            type="text"
            placeholder="Enter new package name"
            value={tapeName}
            onChange={(e) => setTapeName(e.target.value)}
          />
          <input
            type="file"
            accept="image/*"
            onChange={(e) =>
              setCoverUpload(e.target.files ? e.target.files[0] : null)
            }
          />
          <input
            type="number"
            placeholder="Individual beat price"
            value={individualPrice}
            onChange={(e) => setIndividualPrice(e.target.value)}
          />
          <input
            type="number"
            placeholder="Bundle price (all beats)"
            value={bundlePrice}
            onChange={(e) => setBundlePrice(e.target.value)}
          />
          <Button onClick={createPackage} mt={2}>
            Create Package
          </Button>
        </>
      )}

      <input
        type="text"
        placeholder="Enter Beat Name"
        value={beatName}
        onChange={(e) => setBeatName(e.target.value)}
      />
      <input type="file" accept="audio/mpeg" onChange={handleFileChange} />

      <Button onClick={uploadAudio} mt={4}>
        Upload MP3
      </Button>

      {message && <p>{message}</p>}
    </Box>
  );
}
