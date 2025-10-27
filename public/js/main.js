// Connect to Socket.IO server over HTTPS using domain
const socket = io("https://call.deepseahost.com");

new Vue({
  el: '#app',
  data: {
    name: '',
    tempName: '',
    users: {},
    socketId: null,
    pc: null,
    localStream: null,
    remoteStream: null,
    incomingCall: null,
    callerId: null,
    targetId: null
  },
  mounted() {
    socket.on('connect', () => {
      this.socketId = socket.id;
    });

    socket.on('users', users => {
      this.users = users;
    });

    // Incoming call
    socket.on('incoming-call', data => {
      console.log('Incoming call:', data);
      this.incomingCall = data;
      this.callerId = data.from;
    });

    // Receive offer
    socket.on('offer', async (data) => {
      console.log("Received offer from", data.from);
      this.createPeerConnection(data.from);

      await this.pc.setRemoteDescription(new RTCSessionDescription(data.sdp));

      this.localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.localStream.getTracks().forEach(track => this.pc.addTrack(track, this.localStream));

      const answer = await this.pc.createAnswer();
      await this.pc.setLocalDescription(answer);

      socket.emit('answer', { target: data.from, sdp: answer });
    });

    // Receive answer
    socket.on('answer', async (data) => {
      console.log("Received answer from", data.from);
      if (!this.pc) return;
      if (this.pc.signalingState === "have-local-offer") {
        await this.pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
      } else {
        console.warn("Skipping setRemoteDescription, state:", this.pc.signalingState);
      }
    });

    // ICE candidates
    socket.on('ice-candidate', async (data) => {
      if (data.candidate && this.pc) {
        try {
          await this.pc.addIceCandidate(new RTCIceCandidate(data.candidate));
        } catch (err) {
          console.error("Error adding ICE candidate:", err);
        }
      }
    });
  },
  methods: {
    join() {
      if (this.tempName.trim()) {
        this.name = this.tempName.trim();
        socket.emit('join', this.name);
      }
    },

    // Start call
    async callUser(targetId) {
      if (this.pc) this.pc.close();

      this.targetId = targetId;
      this.createPeerConnection(targetId);

      try {
        this.localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        this.localStream.getTracks().forEach(track => this.pc.addTrack(track, this.localStream));

        const offer = await this.pc.createOffer();
        await this.pc.setLocalDescription(offer);

        socket.emit('offer', { target: targetId, sdp: offer });
      } catch (err) {
        console.error('Error starting call:', err);
        alert('Microphone permission denied or unavailable.');
      }
    },

    // Accept incoming call
    async acceptCall() {
      if (!this.callerId) return;

      this.createPeerConnection(this.callerId);

      try {
        this.localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        this.localStream.getTracks().forEach(track => this.pc.addTrack(track, this.localStream));
        this.incomingCall = null;
      } catch (err) {
        console.error('Error accessing mic:', err);
        alert('Microphone permission denied.');
      }
    },

    // Create PeerConnection
    createPeerConnection(targetId) {
      this.pc = new RTCPeerConnection({
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          {
            urls: [
              'turn:159.89.172.251:3478?transport=udp',
              'turn:159.89.172.251:5349?transport=tcp'
            ],
            username: 'openai',
            credential: 'password123'
          }
        ]
      });

      // Remote audio stream
      this.remoteStream = new MediaStream();
      this.$refs.remoteAudio.srcObject = this.remoteStream;

      this.pc.ontrack = event => {
        event.streams[0].getTracks().forEach(track => {
          this.remoteStream.addTrack(track);
        });
      };

      // ICE candidates
      this.pc.onicecandidate = event => {
        if (event.candidate) {
          socket.emit('ice-candidate', {
            target: targetId,
            candidate: event.candidate
          });
        }
      };

      // Connection state
      this.pc.onconnectionstatechange = () => {
        console.log('Connection state:', this.pc.connectionState);
        if (this.pc.connectionState === 'disconnected' || this.pc.connectionState === 'failed') {
          if (this.pc) this.pc.close();
          this.pc = null;
        }
      };
    }
  }
});
