import { connect } from 'react-redux'

import Button from '@material-ui/core/Button'
import Grid from '@material-ui/core/Grid'
import List from '@material-ui/core/List'
import ListItem from '@material-ui/core/ListItem'
import ListItemText from '@material-ui/core/ListItemText'
import ListSubheader from '@material-ui/core/ListSubheader'
import moment from 'moment'

import { Link } from 'react-router-dom'

const mapStateToProps = (state) => {
  return {
    me: state.local.me
  }
}

function displayTimeAtK2(user) {
  if (user.startdate) {
    var timeAtK2 = new Date() - new Date(user.startdate)
    var divideBy = {
      d: 86400000,
      m: 2629800000,
      y: 31557600000
    }
    var years = Math.floor(timeAtK2 / divideBy['y'])
    timeAtK2 = timeAtK2 % divideBy['y']
    var months = Math.floor(timeAtK2 / divideBy['m'])
    timeAtK2 = timeAtK2 % divideBy['m']
    var days = Math.floor(timeAtK2 / divideBy['d'])
    let y = ' years, '
    let m = ' months and '
    let d = ' days'
    if (years === 1) y = ' year, '
    if (months === 1) m = ' month and '
    if (days === 1) d = ' day'
    return `${years > 0 ? years + y : ''} ${months > 0 ? months + m : ''} ${days > 0 ? days + d : ''}`
  } else {
    return 'No start date set'
  }
}

function StaffInfoRow({ label, value }) {
  return (
    <div>
      <b>{label}:</b> <span style={{ fontWeight: 100 }}>{value}</span>
      <br />
    </div>
  )
}

function StaffEvents({ staff }) {
  if (!staff.events) {
    return (
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          fontWeight: 100,
          fontSize: 12,
          color: '#aaa'
        }}
      >
        {staff.gmail ? (
          <span>
            The user has not shared their Google Calendar with you. You can request access by entering their Gmail address into the
            &quot;Add a friend&apos;s calendar&quot; field on your Google Calendar sidebar.
          </span>
        ) : (
          <span>The user has not set their Google Calendar account.</span>
        )}
      </div>
    )
  }

  if (staff.events.length < 1) {
    return (
      <div
        style={{
          marginLeft: 24,
          fontWeight: 100,
          fontSize: 12,
          color: '#aaa'
        }}
      >
        No events to display.
      </div>
    )
  }

  return (
    <List subheader={<ListSubheader>Upcoming Events</ListSubheader>}>
      {staff.events.map((event) => {
        return (
          <ListItem
            button
            onClick={() => {
              window.open(event.htmlLink)
            }}
            key={event.id}
          >
            <ListItemText
              primary={event.summary}
              secondary={
                event.start.date ? (
                  <span>{moment(Date.parse(event.start.date)).format('D MMMM')} (all day)</span>
                ) : (
                  <span>{moment(Date.parse(event.start.dateTime)).format('D MMMM, h:mma')} </span>
                )
              }
            />
            <br />
          </ListItem>
        )
      })}
    </List>
  )
}

function StaffCard(props) {
  const { staff } = props
  const path = staff.uid ? '/staff/details/' + staff.uid : '/mydetails'

  return (
    <Grid container>
      <Grid item xs={6}>
        {props.me.auth && props.me.auth['Admin'] && (
          <Link to={path} style={{ textDecoration: 'none' }}>
            <Button style={{ marginBottom: 20 }} variant='outlined'>
              Edit User
            </Button>
            <br />
          </Link>
        )}
        <i>{staff.jobdescription}</i>
        <br />
        <StaffInfoRow label='Office' value={staff.office ? staff.office : 'Office not set.'} />
        <StaffInfoRow
          label='Phone'
          value={staff.workphone ? <a href={'tel:' + staff.workphone}>{staff.workphone}</a> : 'No work phone set.'}
        />
        <StaffInfoRow label='Email' value={staff.email ? <a href={'mailto:' + staff.email}>{staff.email}</a> : 'No email set.'} />
        <StaffInfoRow label='Gmail' value={staff.gmail ? <a href={'mailto:' + staff.gmail}>{staff.gmail}</a> : 'No Gmail set.'} />
        <StaffInfoRow
          label='Personal Phone'
          value={staff.personalphone ? <a href={'tel:' + staff.personalphone}>{staff.personalphone}</a> : 'Personal phone not set.'}
        />
        <hr />
        <StaffInfoRow label='Tertiary' value={staff.tertiary ? staff.tertiary : 'No'} />
        <StaffInfoRow label='IP402' value={staff.ip402 ? 'Yes' : 'No'} />
        <StaffInfoRow label='Asbestos Assessor' value={staff.aanumber ? staff.aanumber : 'No'} />
        <StaffInfoRow label='NZQA Unit Standards' value={staff.nzqa && staff.nzqa.length > 0 ? staff.nzqa.join(', ') : 'None'} />
        <StaffInfoRow label='NZQA Training' value={staff.nzqatraining ? staff.nzqatraining : 'None'} />
        <StaffInfoRow label='First Aid' value={staff.firstaid ? staff.firstaid : 'No'} />
        <StaffInfoRow label='Mask Fit Tested' value={staff.maskfit ? staff.maskfit : 'No'} />
        <hr />
        <StaffInfoRow
          label='Start Date at K2'
          value={staff.startdate ? moment(staff.startdate).format('D MMMM YYYY') : 'Start date not set.'}
        />
        <StaffInfoRow label='Time at K2' value={displayTimeAtK2(staff)} />
        <hr />
        <StaffInfoRow label='Asbestos Air Analyst' value={staff.auth && staff.auth['Asbestos Air Analysis'] ? 'Yes' : 'No'} />
        <StaffInfoRow label='Asbestos Bulk Analyst' value={staff.auth && staff.auth['Asbestos Bulk Analysis'] ? 'Yes' : 'No'} />
        <StaffInfoRow label='Asbestos Checker' value={staff.auth && staff.auth['Analysis Checker'] ? 'Yes' : 'No'} />
      </Grid>
      <Grid item xs={6}>
        <StaffEvents staff={staff} />
      </Grid>
    </Grid>
  )
}

export default connect(mapStateToProps)(StaffCard)
