import { useRef, useEffect } from "react"

const VideoCard = ({ Usuario, stream, toggleCamera, toggleMic, isSelf }) => {
  const videoRef = useRef(null)

  useEffect(() => {
  const video = videoRef.current
  if (!video) return

  video.srcObject = stream || null

  if (stream) {

    const playVideo = () => {

      const promise = video.play()

      if (promise !== undefined) {
        promise.catch(() => {
          setTimeout(() => {
            video.play()
          }, 300)
        })
      }

    }

    video.onloadedmetadata = playVideo

  }

  return () => {
    if (video) video.srcObject = null
  }

}, [stream])

  return (
    <div className="card w-100 shadow-sm">
      <div style={{ position: 'relative', background: '#000', borderRadius: '8px', overflow: 'hidden' }}>
        <video 
          ref={videoRef} 
          className="card-img-top" 
          autoPlay 
          muted={isSelf} 
          playsInline 
          style={{ width: '100%', height: 'auto', display: 'block', minHeight: '150px' }}
        />

        {!stream && (
          <div className="position-absolute top-50 start-50 translate-middle text-white">
            <span className="spinner-border spinner-border-sm"></span>
          </div>
        )}
      </div>

      <div className="card-body">
        <h5 className="card-title text-truncate" style={{ fontSize: '0.9rem' }}>
          {Usuario}
        </h5>

        {isSelf && (
          <div className="d-flex justify-content-center gap-2">
            <button className="btn btn-primary btn-sm" onClick={toggleCamera}>
              <i className="bi bi-camera-video"></i>
            </button>

            <button className="btn btn-danger btn-sm" onClick={toggleMic}>
              <i className="bi bi-mic"></i>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default VideoCard