import { withStyles } from '@material-ui/core/styles'
import { styles } from 'config/styles'
import React from 'react'
import { connect } from 'react-redux'

import Avatar from '@material-ui/core/Avatar'
import Card from '@material-ui/core/Card'
import CardActions from '@material-ui/core/CardActions'
import CardContent from '@material-ui/core/CardContent'
import Grow from '@material-ui/core/Grow'
import IconButton from '@material-ui/core/IconButton'
import Tooltip from '@material-ui/core/Tooltip'
import Typography from '@material-ui/core/Typography'
import Linkify from 'react-linkify'
import CommentListItem from './CommentListItem'

import CommentIcon from '@material-ui/icons/AddComment'
import ReadIcon from '@material-ui/icons/CheckBox'
import DiscardIcon from '@material-ui/icons/Delete'
import EditIcon from '@material-ui/icons/Edit'
import WhosReadIcon from '@material-ui/icons/HowToReg'
import PinIcon from '@material-ui/icons/Star'

import JobLeadsIcon from '@material-ui/icons/Call'
import ReportIcon from '@material-ui/icons/ImportContacts'
import HealthIcon from '@material-ui/icons/LocalHospital'
import GeneralIcon from '@material-ui/icons/Note'
import ClientIcon from '@material-ui/icons/RecordVoiceOver'
import AnnouncementIcon from '@material-ui/icons/Announcement'
import BuildIcon from '@material-ui/icons/Build'
import ComputerIcon from '@material-ui/icons/Computer'
import { fetchNotices, readNotice, removeNoticeReads } from 'actions/local'
import { showModal } from 'actions/modal'
import moment from 'moment'

import { auth, noticesRef, usersRef } from 'config/firebase'
import { COMMENT, NOTICES, WHOS_READ } from 'constants/modal-types'

const mapStateToProps = (state) => {
  return {
    me: state.local.me,
    noticeReads: state.local.noticeReads
  }
}

const mapDispatchToProps = (dispatch) => {
  return {
    showModal: (modal) => dispatch(showModal(modal)),
    fetchNotices: (update) => dispatch(fetchNotices(update))
  }
}

const generalIcon = <GeneralIcon style={{ color: '#6fa1b6', fontSize: 40 }} />
const healthIcon = <HealthIcon style={{ color: 'red', fontSize: 40 }} />
const clientIcon = <ClientIcon style={{ color: '#6fa1b6', fontSize: 40 }} />
const reportIcon = <ReportIcon style={{ color: '#6fa1b6', fontSize: 40 }} />
const jobLeadsIcon = <JobLeadsIcon style={{ color: '#6fa1b6', fontSize: 40 }} />
const announcementIcon = <AnnouncementIcon style={{ color: '#6fa1b6', fontSize: 40 }} />
const equipmentIcon = <BuildIcon style={{ color: '#6fa1b6', fontSize: 40 }} />
const myK2Icon = <ComputerIcon style={{ color: '#6fa1b6', fontSize: 40 }} />
const asbestosIcon = <Avatar style={{ backgroundColor: '#7d6d26', color: 'white' }}>A</Avatar>
const methIcon = <Avatar style={{ backgroundColor: '#ff0065', color: 'white' }}>M</Avatar>
const occIcon = <Avatar style={{ backgroundColor: '#a2539c', color: 'white' }}>O</Avatar>
const bioIcon = <Avatar style={{ backgroundColor: '#87cc14', color: 'white' }}>B</Avatar>
const noiseIcon = <Avatar style={{ backgroundColor: '#995446', color: 'white' }}>N</Avatar>
const stackIcon = <Avatar style={{ backgroundColor: '#e33714', color: 'white' }}>S</Avatar>

const categoryIcons = {
  gen: announcementIcon,
  myk2: myK2Icon,
  eq: equipmentIcon,
  has: healthIcon,
  client: clientIcon,
  reports: reportIcon,
  leads: jobLeadsIcon,
  jqfasb: asbestosIcon,
  jqfmeth: methIcon,
  jqfocc: occIcon,
  jqfbio: bioIcon,
  jqfnoise: noiseIcon,
  jqfstack: stackIcon
}

class NoticeCard extends React.PureComponent {
  render() {
    const { classes, notice, me, noticeReads } = this.props
    const categoryDescription = (notice.categorydesc || '').toLowerCase()
    const avatar = categoryDescription.includes('myk2')
      ? myK2Icon
      : categoryDescription.includes('equipment')
        ? equipmentIcon
        : categoryIcons[notice.category] || generalIcon

    const fav = me.favnotices && me.favnotices.includes(notice.uid)
    const read = noticeReads && noticeReads.includes(notice.uid)
    const edit = me.uid === notice.authorUid || me.auth['Admin'] || me.name === notice.author
    const currentUid = auth.currentUser.uid
    const comments = Object.values(notice.comments || {})
    const incidentDetails = [
      ['Incident No.:', notice.incidentno],
      ['Job:', notice.job],
      ['Staff Involved:', notice.incidentstaff],
      ['Incident Desc.:', notice.incidentdesc],
      ['Learnings:', notice.text]
    ].filter(([, value]) => value)
    const actions = [
      {
        title: 'Pin Notice',
        ariaLabel: 'Pin notice',
        onClick: this.onFavNotice,
        icon: <PinIcon color={fav ? 'secondary' : 'action'} />
      },
      {
        title: 'Mark As Read',
        ariaLabel: 'Mark as read',
        onClick: this.onReadNotice,
        icon: <ReadIcon color={read ? 'secondary' : 'action'} />
      },
      {
        title: 'Add Comment',
        ariaLabel: 'Add comment',
        onClick: this.onAddComment,
        icon: <CommentIcon />
      },
      {
        title: 'Check who has read',
        ariaLabel: 'Check who has read',
        onClick: this.onCheckRead,
        icon: <WhosReadIcon />
      }
    ]
    if (edit) {
      actions.push(
        {
          title: 'Edit Notice',
          ariaLabel: 'Edit notice',
          onClick: this.onEditNotice,
          icon: <EditIcon color='action' />
        },
        {
          title: 'Delete Notice',
          ariaLabel: 'Discard notice',
          onClick: this.onDeleteNotice,
          icon: <DiscardIcon color='action' />
        }
      )
    }

    return (
      <Grow in={true} style={{ transformOrigin: '0 0 0' }} timeout={1000}>
        <Card className={classes.noticeCard}>
          <CardContent>
            <div className={classes.cardHeaderNotice}>
              <div className={classes.flexRow}>
                {avatar}
                <div className={classes.spacerMedium} />
                <div>
                  <Typography className={classes.title} color='textSecondary'>
                    {notice.categorydesc}
                  </Typography>
                  <Typography color='textPrimary'>
                    Submitted by <span className={classes.bold}>{notice.author}</span>
                  </Typography>
                  <Typography className={classes.subtitle} color='textSecondary'>
                    {moment(notice.date).format('ddd, D MMM YYYY')}
                  </Typography>
                </div>
              </div>
            </div>
            <div className={classes.details} color='textSecondary'>
              {notice.category === 'has' ? (
                <div>
                  {incidentDetails.map(([label, value]) => (
                    <div key={label}>
                      <b>{label} </b>
                      {value}
                    </div>
                  ))}
                </div>
              ) : (
                <Linkify>
                  <div className={classes.underline}>{notice.job}</div>
                  {notice.text}
                </Linkify>
              )}
            </div>
            <br />
            {comments.length > 0 && (
              <div>
                <hr />
                <div>
                  {comments.map((comment, index) => (
                    <CommentListItem
                      key={comment.uid || index}
                      comment={comment}
                      edit={
                        notice.authorUid === currentUid ||
                        comment.author.uid === currentUid ||
                        notice.author === me.name ||
                        me.auth['Admin']
                      }
                      onEditComment={() => this.onEditComment(comment)}
                      onDeleteComment={() => this.onDeleteComment(comment)}
                    />
                  ))}
                </div>
                <hr />
              </div>
            )}
          </CardContent>
          <div className={classes.flexColumn}>
            <CardActions className={classes.flexRowLeftAlignEllipsis}>
              {actions.map((action) => (
                <Tooltip title={action.title} key={action.title}>
                  <IconButton aria-label={action.ariaLabel} onClick={action.onClick}>
                    {action.icon}
                  </IconButton>
                </Tooltip>
              ))}
            </CardActions>
          </div>
        </Card>
      </Grow>
    )
  }

  onReadNotice = () => {
    readNotice(this.props.notice, this.props.me, this.props.noticeReads)
  }

  onFavNotice = () => {
    const { notice } = this.props
    let newArray = []
    if (this.props.me.favnotices === undefined) {
      newArray = [notice.uid]
    } else {
      let notices = [...this.props.me.favnotices]
      if (notices.includes(notice.uid)) {
        newArray = notices.filter((item) => item !== notice.uid)
      } else {
        notices.push(notice.uid)
        newArray = notices
      }
    }

    usersRef.doc(auth.currentUser.uid).update({ favnotices: newArray })
  }

  onDeleteNotice = () => {
    const { notice } = this.props
    if (window.confirm('Are you sure you wish to delete this notice?')) {
      removeNoticeReads(notice, this.props.noticeReads)
      noticesRef.doc(notice.uid).delete()
      this.props.fetchNotices(true)
    }
  }

  onEditNotice = () => {
    this.props.showModal({
      modalType: NOTICES,
      modalProps: {
        title: 'Edit Notice',
        doc: this.props.notice
      }
    })
  }

  onAddComment = () => {
    const { notice } = this.props
    this.props.showModal({
      modalType: COMMENT,
      modalProps: {
        title: 'Add Comment',
        doc: {
          comment: {
            text: null,
            author: {
              uid: auth.currentUser.uid,
              name: this.props.me.name
            },
            date: Date()
          },
          notice: notice
        }
      }
    })
  }

  onEditComment = (comment) => {
    const { notice } = this.props
    this.props.showModal({
      modalType: COMMENT,
      modalProps: {
        title: 'Edit Comment',
        doc: {
          comment,
          notice
        }
      }
    })
  }

  onDeleteComment = (comment) => {
    const { notice } = this.props
    const comments = { ...(notice.comments || {}) }
    delete comments[comment.uid]

    noticesRef.doc(notice.uid).update({ comments })
    this.props.fetchNotices(true)
  }

  onCheckRead = () => {
    const { notice } = this.props
    //console.log(notice);
    this.props.showModal({
      modalType: WHOS_READ,
      modalProps: {
        doc: notice
      }
    })
  }
}

export default withStyles(styles)(connect(mapStateToProps, mapDispatchToProps)(NoticeCard))
