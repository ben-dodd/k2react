import Button from '@material-ui/core/Button'
import { withStyles } from '@material-ui/core/styles'
import firebase, { auth } from 'config/firebase'
import { styles } from 'config/styles'
import { Component } from 'react'
import FirebaseAuth from 'react-firebaseui/FirebaseAuth'
import CircularProgress from '@material-ui/core/CircularProgress'
import img_Logo from 'images/logo.png'

class K2SignInScreen extends Component {
  constructor(props) {
    super(props)

    this.state = { signInError: '' }

    this.firebaseUIConfig = {
      signInFlow: 'popup',
      signInOptions: [firebase.auth.GoogleAuthProvider.PROVIDER_ID],
      callbacks: {
        signInSuccessWithAuthResult: () => false,
        signInFailure: (error) => {
          console.error('** Firebase sign-in failed: ', error)
          this.setState({ signInError: error.message || 'Sign-in failed. Please try again.' })
          return false
        }
      }
    }
  }

  render() {
    const { mode, classes, handleLogOut } = this.props
    return (
      <div>
        <img className={classes.signInImage} src={img_Logo} alt='K2 Environmental Ltd' />
        {mode === 'initial' && (
          <div className={classes.signInFirebase}>
            <FirebaseAuth uiConfig={this.firebaseUIConfig} firebaseAuth={auth} />
            {this.state.signInError && (
              <div className={classes.signInWarning} role='alert'>
                {this.state.signInError}
              </div>
            )}
          </div>
        )}
        {mode === 'loginFailed' && (
          <div className={classes.flexRowCentered}>
            <Button variant='outlined' className={classes.signInLogOut} onClick={handleLogOut}>
              Log Out {auth.currentUser.displayName}
            </Button>
            <div className={classes.signInWarning}>
              You have not been authorised to view this site. Please wait for the <a href='mailto:ben@k2.co.nz'>site admin</a> to create
              your account.
            </div>
          </div>
        )}
        {mode === 'loading' && <CircularProgress className={classes.signInCircle} size={'330px'} thickness={2.5} />}
      </div>
    )
  }
}

export default withStyles(styles)(K2SignInScreen)
