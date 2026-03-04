import VideoCard from "./components/videocard"
import { useState, useEffect, useRef } from "react"
import { io } from "socket.io-client"

const App = () => {

  const socketRef = useRef(null)
  const peers = useRef({})
  const pendingCandidates = useRef({})
  const [myId, setMyId] = useState(null)
  const [stream, setStream] = useState(null)
  const [users, setUsers] = useState([])
  const [remoteStreams, setRemoteStreams] = useState({})

  const [cameraOn, setCameraOn] = useState(true)
  const [micOn, setMicOn] = useState(true)

  // -------------------------
  // SOCKET
  // -------------------------
 useEffect(() => {

  if (!stream) return

  socketRef.current = io("https://roxanne-histie-sol.ngrok-free.dev", {
    transports: ["websocket"]
  })

  socketRef.current.on("connect", () => {

    setMyId(socketRef.current.id)

    socketRef.current.emit("join", "sala1")

  })

  return () => socketRef.current.disconnect()

}, [stream])

  // -------------------------
  // GET MEDIA
  // -------------------------
  useEffect(() => {

    const start = async () => {

      const media = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      })

      setStream(media)

    }

    start()

  }, [])

  // -------------------------
  // CREATE PEER
  // -------------------------
  const createPeer = (userId) => {

    if (peers.current[userId]) return peers.current[userId]

    const peer = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
    })

    stream.getTracks().forEach(track => peer.addTrack(track, stream))

    peer.ontrack = (event) => {

  const remoteStream = event.streams[0]

  setRemoteStreams(prev => {

    if (prev[userId]) return prev

    return {
      ...prev,
      [userId]: remoteStream
    }

  })

}

    peer.onicecandidate = (event) => {

      if (event.candidate) {

        socketRef.current.emit("signal", {
          to: userId,
          signal: {
            type: "candidate",
            candidate: event.candidate
          }
        })

      }

    }

    peers.current[userId] = peer

    console.log("Creando peer con:", userId)

    return peer
  }

  // -------------------------
  // SOCKET EVENTS
  // -------------------------
  useEffect(() => {

    if (!stream) return

    const socket = socketRef.current

    // usuarios que ya están
    socket.on("all-users", async (usersList) => {

      setUsers([...new Set([...usersList, socket.id])])
      for (const userId of usersList) {

        const peer = createPeer(userId)

        const offer = await peer.createOffer()

        await peer.setLocalDescription(offer)

        socket.emit("signal", {
          to: userId,
          signal: offer
        })

      }

    })

    // usuario nuevo
   socket.on("user-joined", (id) => {

  setUsers(prev => [...new Set([...prev, id])])

})
    // señales WebRTC
    socket.on("signal", async ({ from, signal }) => {

      let peer = peers.current[from]

      if (!peer) {
        peer = createPeer(from)
      }

      if (signal.type === "offer") {

  await peer.setRemoteDescription(signal)

  const answer = await peer.createAnswer()

  await peer.setLocalDescription(answer)

  socket.emit("signal", {
    to: from,
    signal: answer
  })

  // aplicar candidates pendientes
  if (pendingCandidates.current[from]) {

    for (const candidate of pendingCandidates.current[from]) {
      await peer.addIceCandidate(candidate)
    }

    delete pendingCandidates.current[from]
  }

}

    if (signal.type === "answer") {

  if (!peer.currentRemoteDescription) {
    await peer.setRemoteDescription(signal)
  }

}
     if (signal.type === "candidate") {

  if (peer.remoteDescription) {

    await peer.addIceCandidate(signal.candidate)

  } else {

    if (!pendingCandidates.current[from]) {
      pendingCandidates.current[from] = []
    }

    pendingCandidates.current[from].push(signal.candidate)

  }

}

    })

    // usuario se va
    socket.on("user-left", (id) => {

      if (peers.current[id]) {
        peers.current[id].close()
        delete peers.current[id]
      }

      setUsers(prev => prev.filter(u => u !== id))

      setRemoteStreams(prev => {
        const copy = { ...prev }
        delete copy[id]
        return copy
      })

    })

  }, [stream])

  // -------------------------
  // CONTROLES
  // -------------------------
  const toggleCamera = () => {

    stream.getVideoTracks().forEach(track => {
      track.enabled = !cameraOn
    })

    setCameraOn(!cameraOn)

  }

  const toggleMic = () => {

    stream.getAudioTracks().forEach(track => {
      track.enabled = !micOn
    })

    setMicOn(!micOn)

  }

  // -------------------------
  // GRID AUTOMÁTICO
  // -------------------------
  const columns =
    users.length === 1 ? "col-12" :
    users.length === 2 ? "col-6" :
    users.length <= 4 ? "col-md-6" :
    "col-md-4"

  // -------------------------
  // RENDER
  // -------------------------
  return (

    <div className="container mt-4">

      <h1>VideoConferencia</h1>

      <div className="row g-3">

        {users.map(user => {

          const userStream = user === myId ? stream : remoteStreams[user]


          return (

            <div className={columns} key={user}>

              <VideoCard
                Usuario={user.slice(0,5)}
                stream={userStream}
                toggleCamera={toggleCamera}
                toggleMic={toggleMic}
                isSelf={user === myId}
              />

            </div>

          )

        })}

      </div>

    </div>

  )

}

export default App